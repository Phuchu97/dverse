export type CommentTarget =
  | { scope: 'chapter'; id: string }
  | { scope: 'series'; id: string }

export function commentQueryKey(target: CommentTarget, sort: 'newest' | 'oldest' = 'newest') {
  return ['comments', target.scope, target.id, sort] as const
}

export function commentListPrefix(target: CommentTarget) {
  return ['comments', target.scope, target.id] as const
}
