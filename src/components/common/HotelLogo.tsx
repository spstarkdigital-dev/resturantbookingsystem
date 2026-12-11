import { HOTEL_NAME, HOTEL_LOGO_SRC } from '../../utils/brand'

type Props = {
  /** Stack logo above the name */
  stacked?: boolean
  /** Show hotel name next to / under logo */
  showName?: boolean
  /** Inverse text for dark backgrounds */
  light?: boolean
  /** Logo box size */
  size?: 'sm' | 'md' | 'lg'
  className?: string
  nameClassName?: string
}

const sizes = {
  sm: 'h-8 w-8 sm:h-9 sm:w-9',
  md: 'h-10 w-10',
  lg: 'h-14 w-14 sm:h-16 sm:w-16',
}

export default function HotelLogo({
  stacked = false,
  showName = true,
  light = false,
  size = 'sm',
  className = '',
  nameClassName = '',
}: Props) {
  const img = (
    <img
      src={HOTEL_LOGO_SRC}
      alt={`${HOTEL_NAME} logo`}
      className={`${sizes[size]} shrink-0 rounded-xl object-cover shadow-sm ring-1 ring-black/5`}
    />
  )

  if (!showName) return <div className={className}>{img}</div>

  if (stacked) {
    return (
      <div className={`flex flex-col items-start gap-2 ${className}`}>
        {img}
        <span
          className={`font-display font-semibold tracking-tight ${
            light ? 'text-white' : 'text-slate-900'
          } ${nameClassName || 'text-base sm:text-lg'}`}
        >
          {HOTEL_NAME}
        </span>
      </div>
    )
  }

  return (
    <div className={`flex min-w-0 items-center gap-2.5 sm:gap-3 ${className}`}>
      {img}
      <span
        className={`truncate font-display font-semibold tracking-tight ${
          light ? 'text-white' : 'text-slate-900'
        } ${nameClassName || 'text-sm sm:text-base'}`}
      >
        {HOTEL_NAME}
      </span>
    </div>
  )
}
