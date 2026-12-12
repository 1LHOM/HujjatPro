// Shared dimensions for the HTML preview and editable Word cover, in points.
export function coverTitleSize(title) {
  if (title.length > 95) return 20
  if (title.length > 70) return 22
  if (title.length > 48) return 26
  if (title.length > 30) return 32
  return 38
}

// Leave extra white space for titles and organization names that may wrap.
export function compactCover(model) {
  return model.title.length + model.organization.length + model.author.length > 140
}
