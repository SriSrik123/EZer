import {
  BatteryCharging,
  Bell,
  CalendarClock,
  Cloud,
  Coffee,
  Mail,
  MailWarning,
  MessageSquare,
  Moon,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Target,
  Timer,
  Zap,
  type LucideIcon,
} from 'lucide-react'

/**
 * Curated icon set (rather than lucide-react's full `icons` dictionary) so
 * the AI-suggested icon names resolve without pulling every Lucide icon
 * into the bundle. Unknown names fall back to Sparkles.
 */
const ICON_MAP: Record<string, LucideIcon> = {
  BatteryCharging,
  Bell,
  CalendarClock,
  Cloud,
  Coffee,
  Mail,
  MailWarning,
  MessageSquare,
  Moon,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Target,
  Timer,
  Zap,
}

interface SkillIconProps {
  name: string
  className?: string
}

export function SkillIcon({ name, className }: SkillIconProps) {
  const Icon = ICON_MAP[name] ?? Sparkles
  return <Icon className={className} strokeWidth={1.75} />
}
