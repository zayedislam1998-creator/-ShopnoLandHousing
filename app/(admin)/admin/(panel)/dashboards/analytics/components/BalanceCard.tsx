import { Card, CardBody, CardHeader, Col } from 'react-bootstrap'

export default function BalanceCard({ received, spent, currency }: { received: number; spent: number; currency: string }) {
  const money = (amount: number) => currency + ' ' + amount.toLocaleString('en-US')
  return (
    <Col xl={4}>
      <Card>
        <CardHeader><h2 className="h5 mb-0">12-month cash summary</h2></CardHeader>
        <CardBody>
          <dl className="mb-0">
            <dt>Received</dt><dd>{money(received)}</dd>
            <dt>Refunds and expenses</dt><dd>{money(spent)}</dd>
            <dt>Net cash flow</dt><dd>{money(received - spent)}</dd>
          </dl>
        </CardBody>
      </Card>
    </Col>
  )
}
