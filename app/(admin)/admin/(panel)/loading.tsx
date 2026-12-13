export default function AdminPanelLoading() {
  return (
    <div className="py-3">
      <div className="placeholder-glow mb-3">
        <span className="placeholder col-4 rounded py-3" />
      </div>
      <div className="row g-3 mb-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="col-sm-6 col-xl-3">
            <div className="card mb-0">
              <div className="card-body placeholder-glow py-4">
                <span className="placeholder col-6 mb-2 d-block" />
                <span className="placeholder col-4 py-2 d-block" />
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="card">
        <div className="card-body placeholder-glow py-5">
          <span className="placeholder col-12 mb-2 d-block" />
          <span className="placeholder col-10 mb-2 d-block" />
          <span className="placeholder col-8 d-block" />
        </div>
      </div>
    </div>
  )
}
