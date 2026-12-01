import Image from 'next/image'
import Link from 'next/link'

interface LogoProps {
  href?: string
}

export default function Logo({ href = '/' }: LogoProps) {
  return (
    <Link
      href={href}
      aria-label='Hemolog home'
      className='relative inline-block h-[25px] w-[85px] text-ink sm:h-[36px] sm:w-[122px]'
    >
      <Image
        src='/images/hemolog-logo-2x-dark.png'
        alt='Hemolog logo'
        fill
        sizes='(max-width: 640px) 85px, 122px'
        loading='eager'
        className='object-contain dark:hidden'
      />
      <Image
        src='/images/hemolog-logo-2x.png'
        alt='Hemolog logo'
        fill
        sizes='(max-width: 640px) 85px, 122px'
        loading='eager'
        className='hidden object-contain dark:block'
      />
    </Link>
  )
}
