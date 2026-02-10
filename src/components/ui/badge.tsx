import * as React from 'react'
import { cn } from '@/lib/utils'

type BadgeColor = 'gray' | 'green' | 'blue' | 'purple' | 'orange' | 'red' | 'black' | 'yellow'

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  color?: BadgeColor
}

const colorMap: Record<BadgeColor, string> = {
  gray: 'bg-gray-100 text-gray-700 border-gray-200',
  green: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  blue: 'bg-blue-50 text-blue-700 border-blue-100',
  purple: 'bg-purple-50 text-purple-700 border-purple-100',
  orange: 'bg-orange-50 text-orange-700 border-orange-100',
  red: 'bg-red-50 text-red-700 border-red-100',
  black: 'bg-gray-900 text-white border-gray-900',
  yellow: 'bg-yellow-50 text-yellow-700 border-yellow-100'
}

function Badge({ className, color = 'gray', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'px-2 py-0.5 rounded text-[10px] uppercase font-bold border',
        colorMap[color],
        className
      )}
      {...props}
    />
  )
}

export { Badge }
export type { BadgeColor }
