import { getCategory } from '@/constants/categories'
import type { CategoryId } from '@/types'

interface CategoryBadgeProps {
  category: CategoryId
  className?: string
}

/** 分类小标签，带分类色 */
export default function CategoryBadge({ category, className = '' }: CategoryBadgeProps) {
  const cat = getCategory(category)
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${className}`}
      style={{ backgroundColor: cat.bg, color: cat.color }}
    >
      {cat.label}
    </span>
  )
}
