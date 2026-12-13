'use client'
export default function PrintButton() {
  return <button type="button" className="btn btn-sm btn-outline-secondary" onClick={()=>window.print()}>Print page</button>
}
