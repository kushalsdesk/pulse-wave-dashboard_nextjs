import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  "group/button inline-flex h-[38px] shrink-0 items-center justify-center gap-2 rounded-[8px] border border-transparent bg-clip-padding px-4 text-base font-medium whitespace-nowrap transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'bg-foreground text-background hover:bg-foreground/85',
        outline: 'border-border bg-background text-foreground hover:bg-foreground/[0.05]',
        secondary: 'border-border bg-secondary text-secondary-foreground hover:bg-secondary/70',
        ghost: 'text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground',
        destructive: 'border border-danger/45 text-danger hover:bg-danger/10',
        link: 'h-auto px-0 text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-[38px] px-4',
        xs: 'h-7 gap-1 rounded-[4px] px-2 text-xs',
        sm: 'h-8 gap-1.5 rounded-[6px] px-3 text-sm',
        lg: 'h-10 px-5',
        icon: 'size-[38px] px-0',
        'icon-xs': 'size-6 rounded-[4px] px-0',
        'icon-sm': 'size-8 rounded-[6px] px-0',
        'icon-lg': 'size-10 px-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

function Button({
  className,
  variant = 'default',
  size = 'default',
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
