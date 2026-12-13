'use client'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

export default function AddClassBody({ headerStyle = 4 }: { headerStyle?: number }) {
	const pathname = usePathname()

	useEffect(() => {
		const bodyElement = document.querySelector('body')
		if (!bodyElement) return

		bodyElement.classList.remove('homepage2-body', 'homepage4-body', 'homepage3-body', 'homepage1-body')

		if (pathname === '/index2') {
			bodyElement.classList.add('homepage2-body')
		} else if (pathname === '/index3') {
			bodyElement.classList.add('homepage3-body')
		} else if (pathname === '/index4') {
			bodyElement.classList.add('homepage4-body')
		} else {
			const normalized = headerStyle === 5 ? 1 : Math.min(4, Math.max(1, Number(headerStyle) || 4))
			bodyElement.classList.add(`homepage${normalized}-body`)
		}
	}, [pathname, headerStyle])

	return null
}
