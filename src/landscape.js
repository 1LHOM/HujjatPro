// Draw the same original cover at preview and print resolutions, entirely offline.
function landscape(ctx, accent) {
  let seed = 72617
  function rand() {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 4294967296
  }
  const channels = accent.match(/../g).map(hex => parseInt(hex, 16))
  function tone(value) {
    const target = value < 1 ? [255, 255, 255] : [4, 17, 45]
    const values = channels.map((v, i) => Math.round(v + (target[i] - v) * Math.abs(1 - value)))
    return 'rgb(' + values.join(',') + ')'
  }
  function gradient(from, to, y, bottom) {
    const fill = ctx.createLinearGradient(0, y, 0, bottom)
    fill.addColorStop(0, from)
    fill.addColorStop(1, to)
    return fill
  }
  function shape(points, fill) {
    ctx.beginPath()
    points.forEach(([x, y]) => ctx.lineTo(x, y))
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
  }
  function jagged(points, roughness) {
    const path = [points[0]]
    function segment([x1,y1], [x2,y2]) {
      if (x2 - x1 < 3) {
        path.push([x2,y2])
        return
      }
      const midpoint = [(x1+x2)/2, (y1+y2)/2 + (rand()-.5) * roughness * Math.pow(x2-x1, .7)]
      segment([x1,y1], midpoint)
      segment(midpoint, [x2,y2])
    }
    for (let i = 1; i < points.length; i++) segment(points[i-1], points[i])
    return path
  }
  function pine(x, base, h, fill) {
    const points = [[x,base-h]]
    for (const direction of [1,-1]) {
      const side = []
      for (let i = 1; i <= 12; i++) {
        const k = i / 12
        const dx = direction * h * (.022 + k * (.1 + .06 * rand()))
        const y = base - h * (1-k)
        side.push([x+dx*.43,y-h*.086],[x+dx*.8,y-h*.04],[x+dx*.68,y-h*.044],[x+dx,y])
      }
      points.push(...(direction === 1 ? side : side.reverse()))
    }
    shape(points, fill)
  }
  function ridge(points, startColor, endColor, bottom, treeSize=0) {
    const outline = jagged(points, treeSize ? .47 : 1.5)
    const fill = gradient(tone(startColor), tone(endColor), Math.min(...points.map(p=>p[1])), bottom)
    shape([...outline,[1000,bottom],[0,bottom]], fill)
    if (treeSize) {
      for (const [x,y] of outline) pine(x,y+1, treeSize * (.15 + rand()**2), fill)
    }
  }

  ctx.fillStyle = gradient('#fff', tone(.21), 0, 255)
  ctx.fillRect(0, 0, 1000, 545)
  ctx.beginPath()
  ctx.arc(697, 138, 60, 0, 2*Math.PI)
  ctx.fillStyle = gradient('#FFCD77', '#FFECC2', 78, 205)
  ctx.fill()
  // Light wisps behind the mountain peaks.
  for (let i=0; i<14; i++) {
    const x = rand()*1100 - 150, y = 95 + rand()*95
    shape([[x,y], [x+118,y-2], [x+152,y-6], [x+178,y-4], [x+300,y]], '#ffffff91')
  }
  ridge([[0,146],[55,133],[192,169],[307,126],[358,153],[401,149],[510,187],[565,155],[612,174],[657,156],[682,166],[782,119],[831,145],[898,124],[1000,143]], .23, .07, 335)
  ridge([[0,150],[95,187],[151,148],[205,183],[240,171],[301,198],[336,189],[454,232],[543,196],[600,221],[735,177],[748,180],[864,132],[911,155],[1000,108]], .46, .12, 332)
  ridge([[0,162],[56,181],[77,172],[169,218],[198,203],[326,242],[411,250],[487,266],[581,242],[676,221],[721,226],[816,197],[918,190],[1000,146]], .63, .22, 339)
  ridge([[0,196],[74,211],[112,243],[213,256],[264,249],[327,273],[417,280],[520,308],[657,278],[750,270],[832,240],[907,233],[1000,198]], .78, .4, 351, 8)
  // Lake and reflected light.
  ctx.fillStyle = gradient(tone(.08), tone(.64), 325, 540)
  ctx.fillRect(0, 325, 1000, 225)
  for (let i=0; i<175; i++) {
    const x = rand()*1000
    const y = 325 + rand()*210
    ctx.fillStyle = i%3===0 ? '#FFFFFF7d' : tone(.35)
    ctx.fillRect(x, y, rand()*80, rand()*2.4)
  }
  // Offset shorelines on either side of the lake frame the opening in the valley.
  function bank(outline, light, dark, treeHeight, waterline) {
    const fill = gradient(tone(light),tone(dark),outline[0][1],waterline)
    const path = jagged(outline[0][0] === 0 ? outline : [...outline].reverse(), .55)
    shape([...path,[outline[0][0],waterline]],fill)
    for(const [x,y] of path) {
      const h = treeHeight * (.12 + rand()**2) * Math.min(1, Math.max(0,waterline-y)/65)
      if (h > 1) pine(x, y+2, h, fill)
    }
  }
  bank([[0,228],[140,275],[272,295],[376,319],[429,322],[472,338],[538,348]], 1.08, .63, 11, 348)
  bank([[1000,239],[854,282],[787,304],[696,322],[626,349],[492,364]], 1.03, .86, 22, 364)
  bank([[0,261],[85,275],[134,290],[203,299],[282,342],[361,357],[424,386],[545,395]], 1.34, 1, 30, 395)
  bank([[1000,263],[936,293],[852,321],[761,353],[705,370],[688,394],[583,420]], 1.49, 1.22, 43, 420)
  bank([[0,313],[79,337],[164,362],[210,370],[265,405],[327,417],[444,448]], 1.65, 1.45, 59, 448)
  bank([[1000,352],[902,395],[827,423],[747,448],[632,466],[578,501],[222,550]], 1.72, 1.93, 78, 550)
  bank([[0,403],[129,448],[251,465],[345,502],[517,550]], 1.82, 1.95, 87, 550)
  for (const [x,y,h] of [[12,468,222],[59,459,167],[107,498,204],[150,501,142],[205,512,151],[266,549,122],[938,480,242],[984,445,157],[882,536,225],[814,540,191],[755,536,128],[694,552,147]]) {
    pine(x,y,h,tone(1.89))
  }

  ctx.strokeStyle = tone(1.67)
  for (const [x,y,k] of [[292,78,.9],[363,52,1.08],[403,87,.72],[341,106,.54],[447,64,.45]]) {
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(k,k)
    ctx.rotate((rand()-.5)*.8)
    ctx.beginPath()
    ctx.moveTo(-16,-6)
    ctx.quadraticCurveTo(-5,-7,0,0)
    ctx.quadraticCurveTo(6,-9,16,-10)
    ctx.lineWidth = 3.4
    ctx.stroke()
    ctx.restore()
  }
}

export function paintCover(canvas, color, compact = false) {
  const width = canvas.width
  const height = canvas.height
  const artHeight = width * (compact ? .38 : .54)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = 'white'
  ctx.fillRect(0,0,width,height)
  ctx.save()
  ctx.translate(0,height-artHeight)
  ctx.scale(width/1000,artHeight/540)
  landscape(ctx, color.slice(1))
  ctx.restore()
}

export async function coverPng(color, compact) {
  const canvas = document.createElement('canvas')
  canvas.width = 1680
  canvas.height = 2376
  paintCover(canvas, color, compact)
  const blob = await new Promise(resolve => canvas.toBlob(resolve))
  return new Uint8Array(await blob.arrayBuffer())
}
