export class ValidationError extends Error {
  constructor(field, message) { super(message); this.name = 'ValidationError'; this.field = field; }
}
export class NotFoundError extends Error {
  constructor(entity, id) { super(`${entity} با شناسه ${id} پیدا نشد`); this.name = 'NotFoundError'; this.entity = entity; this.id = id; }
}
