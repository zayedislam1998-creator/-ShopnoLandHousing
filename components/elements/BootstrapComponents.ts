"use client"

import { Collapse, Popover, Tab, Tooltip } from "bootstrap"
import { useEffect } from "react"

function BootstrapComponents() {
	useEffect(() => {
		// Remove specific inline styles from body
		document.body.style.removeProperty("overflow")
		document.body.style.removeProperty("padding-right")

		// Initialize all tooltips
		const tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltip"]')
		const tooltips = Array.from(tooltipTriggerList, (el) => new Tooltip(el))

		// Initialize all popovers
		const popoverTriggerList = document.querySelectorAll('[data-bs-toggle="popover"]')
		const popovers = Array.from(popoverTriggerList, (el) => new Popover(el))

		// Initialize tabs and pills
		const tabTriggerList = document.querySelectorAll('[data-bs-toggle="tab"], [data-bs-toggle="pill"]')
		const tabs = Array.from(tabTriggerList, (el) => new Tab(el))

		// Initialize accordions
		const accordionHeaders = document.querySelectorAll<HTMLElement>('[data-bs-toggle="collapse"]')
		const listeners = Array.from(accordionHeaders, (header) => {
			const handleClick = () => {
				const target = header.getAttribute("data-bs-target")
				if (target) {
					const collapseElement = document.querySelector(target)
					if (collapseElement) {
						const collapseInstance = Collapse.getOrCreateInstance(collapseElement)
						collapseInstance.toggle()
					}
				}
			}

			header.addEventListener("click", handleClick)

			return { header, handleClick }
		})

		// Cleanup function
		return () => {
			tooltips.forEach((t) => t.dispose())
			popovers.forEach((p) => p.dispose())
			tabs.forEach((t) => t.dispose())
			listeners.forEach(({ header, handleClick }) => {
				header.removeEventListener("click", handleClick)
			})
		}
	}, [])

	// Return null as we're not rendering any JSX
	return null
}

export default BootstrapComponents

