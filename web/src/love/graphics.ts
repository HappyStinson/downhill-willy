/** love.graphics on a 2D canvas. Only what the games use. */

type Drawable = Image | Canvas
type Align = 'left' | 'center' | 'right'

class Image {
  private wrap = 'clamp'
  private pattern: CanvasPattern | null = null

  constructor(readonly source: HTMLImageElement) {}

  getWidth() {
    return this.source.naturalWidth
  }

  getHeight() {
    return this.source.naturalHeight
  }

  setWrap(horizontal: string) {
    this.wrap = horizontal
  }

  repeatPattern(ctx: CanvasRenderingContext2D) {
    if (this.wrap !== 'repeat') return null
    return (this.pattern ??= ctx.createPattern(this.source, 'repeat'))
  }
}

class Canvas {
  readonly source = document.createElement('canvas')
  readonly ctx = this.source.getContext('2d')!

  constructor(width: number, height: number) {
    this.source.width = width
    this.source.height = height
  }

  getWidth() {
    return this.source.width
  }

  getHeight() {
    return this.source.height
  }
}

/** A part of an image. The image counts as `imageWidth` x `imageHeight` large, whatever its real size. */
class Quad {
  constructor(
    readonly x: number,
    readonly y: number,
    readonly width: number,
    readonly height: number,
    readonly imageWidth: number,
    readonly imageHeight: number,
  ) {}
}

class Font {
  readonly css: string
  private readonly height: number

  constructor(private readonly ctx: CanvasRenderingContext2D, family: string, size: number) {
    this.css = `${size}px ${family}`
    ctx.save()
    // Browsers round the metrics to whole pixels, so measure a large size and scale it down
    ctx.font = `1000px ${family}`
    const metrics = ctx.measureText('')
    ctx.restore()
    this.height = Math.round(((metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent) * size) / 1000)
  }

  getHeight() {
    return this.height
  }

  /** LÖVE places the baseline from the line height, not from the ascent of the font. */
  getBaseline() {
    return Math.floor(this.height / 1.25 + 0.5)
  }

  getWidth(text: string) {
    this.ctx.save()
    this.ctx.font = this.css
    const { width } = this.ctx.measureText(text)
    this.ctx.restore()
    return Math.round(width)
  }

  wrap(text: string, limit: number) {
    return text.split('\n').flatMap((paragraph) => {
      const lines: string[] = []
      let line = ''
      for (const word of paragraph.split(' ')) {
        const longer = line ? `${line} ${word}` : word
        if (line && this.getWidth(longer) > limit) {
          lines.push(line)
          line = word
        } else {
          line = longer
        }
      }
      return [...lines, line]
    })
  }
}

export function createGraphics(
  screen: HTMLCanvasElement,
  images: Map<string, HTMLImageElement>,
  fontFamilies: Map<string, string>,
) {
  const screenCtx = screen.getContext('2d')!
  let ctx = screenCtx
  let color = { css: 'rgb(255 255 255)', alpha: 1 }
  let font = new Font(ctx, 'sans-serif', 12)

  /** Match the canvas to the size of the page, in physical pixels. */
  function resize() {
    const width = Math.round(screen.clientWidth * devicePixelRatio)
    const height = Math.round(screen.clientHeight * devicePixelRatio)
    // Setting the size also clears the canvas, so only do it on a real change
    if (screen.width !== width) screen.width = width
    if (screen.height !== height) screen.height = height
  }

  function drawQuad(target: CanvasRenderingContext2D, drawable: Drawable, quad: Quad) {
    const scaleX = drawable.getWidth() / quad.imageWidth
    const scaleY = drawable.getHeight() / quad.imageHeight
    const pattern = drawable instanceof Image && drawable.repeatPattern(target)
    if (pattern) {
      pattern.setTransform(new DOMMatrix().scale(1 / scaleX, 1 / scaleY).translate(-quad.x * scaleX, -quad.y * scaleY))
      target.fillStyle = pattern
      target.fillRect(0, 0, quad.width, quad.height)
    } else {
      target.drawImage(
        drawable.source,
        quad.x * scaleX, quad.y * scaleY, quad.width * scaleX, quad.height * scaleY,
        0, 0, quad.width, quad.height,
      )
    }
  }

  const api = {
    newImage(path: string) {
      const image = images.get(path)
      if (!image) throw new Error(`Could not open file ${path}. Does not exist.`)
      return new Image(image)
    },

    newCanvas: (width?: number, height?: number) => new Canvas(width ?? screen.width, height ?? screen.height),

    newQuad: (x: number, y: number, width: number, height: number, imageWidth: number, imageHeight: number) =>
      new Quad(x, y, width, height, imageWidth, imageHeight),

    newFont(path: string, size?: number) {
      const family = fontFamilies.get(path)
      if (!family) throw new Error(`Could not open file ${path}. Does not exist.`)
      return new Font(screenCtx, family, size ?? 12)
    },

    getWidth: () => screen.width,
    getHeight: () => screen.height,

    setCanvas(canvas?: Canvas) {
      ctx = canvas?.ctx ?? screenCtx
    },

    /** Applies to text and shapes. Images only use the alpha, they are not tinted. */
    setColor(r: number, g: number, b: number, a: number) {
      color = { css: `rgb(${r * 255} ${g * 255} ${b * 255})`, alpha: a }
    },

    setFont(newFont: Font) {
      font = newFont
    },

    /** draw(drawable, x, y, r, sx, sy, ox, oy) or draw(drawable, quad, x, y, r, sx, sy, ox, oy) */
    draw(drawable: Drawable, ...args: (Quad | number | null | undefined)[]) {
      const quad = args[0] instanceof Quad ? args[0] : null
      const [x, y, rotation, scaleX, scaleY, offsetX, offsetY] = (quad ? args.slice(1) : args) as (number | null)[]
      const sx = scaleX ?? 1

      ctx.save()
      ctx.globalAlpha = color.alpha
      ctx.translate(x ?? 0, y ?? 0)
      ctx.rotate(rotation ?? 0)
      ctx.scale(sx, scaleY ?? sx)
      ctx.translate(-(offsetX ?? 0), -(offsetY ?? 0))
      if (quad) drawQuad(ctx, drawable, quad)
      else ctx.drawImage(drawable.source, 0, 0)
      ctx.restore()
    },

    rectangle(mode: 'fill' | 'line', x: number, y: number, width: number, height: number) {
      ctx.save()
      ctx.globalAlpha = color.alpha
      ctx.fillStyle = ctx.strokeStyle = color.css
      if (mode === 'fill') ctx.fillRect(x, y, width, height)
      else ctx.strokeRect(x, y, width, height)
      ctx.restore()
    },

    printf(text: string | number, x: number, y: number, limit: number, align?: Align) {
      ctx.save()
      ctx.globalAlpha = color.alpha
      ctx.fillStyle = color.css
      ctx.font = font.css
      font.wrap(String(text), limit).forEach((line, i) => {
        const space = limit - font.getWidth(line)
        const indent = align === 'right' ? space : align === 'center' ? Math.floor(space / 2) : 0
        ctx.fillText(line, x + indent, y + font.getBaseline() + i * font.getHeight())
      })
      ctx.restore()
    },
  }

  /** What love.run does before love.draw. */
  function beginFrame() {
    ctx = screenCtx
    resize()
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, screen.width, screen.height)
  }

  resize()
  return { api, beginFrame }
}
