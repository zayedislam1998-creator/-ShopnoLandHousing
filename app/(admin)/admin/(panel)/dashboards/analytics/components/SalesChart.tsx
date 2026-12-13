import { Card, CardBody, CardHeader, Col } from 'react-bootstrap'

export type CashFlowMonth = { month: string; received: number; spent: number }

export default function SalesChart({ months, currency }: { months: CashFlowMonth[]; currency: string }) {
  const max = Math.max(1, ...months.flatMap(month => [month.received, month.spent]))
  const money = (amount: number) => currency + ' ' + amount.toLocaleString('en-US')
  return (
    <Col xl={8}>
      <Card>
        <CardHeader><h2 className="h5 mb-0">Cash flow · Last 12 months</h2></CardHeader>
        <CardBody>
          <div className="table-responsive">
            <table className="table align-middle">
              <caption>Payments received, refunds and expenses by month</caption>
              <thead><tr><th scope="col">Month</th><th scope="col">Received</th><th scope="col">Paid out</th></tr></thead>
              <tbody>
                {months.map(month => (
                  <tr key={month.month}>
                    <th scope="row" className="text-nowrap">{month.month}</th>
                    <td className="w-50">
                      <span>{money(month.received)}</span>
                      <div aria-hidden="true" className="progress" style={{ height: 4 }}>
                        <div className="progress-bar bg-success" style={{ width: (100 * month.received / max) + '%' }} />
                      </div>
                    </td>
                    <td className="w-50">
                      <span>{money(month.spent)}</span>
                      <div aria-hidden="true" className="progress" style={{ height: 4 }}>
                        <div className="progress-bar bg-danger" style={{ width: (100 * month.spent / max) + '%' }} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>
    </Col>
  )
}
