import { Card, CardBody, Col, Row } from 'react-bootstrap'

export default function Statistics({ propertiesCount, agentsCount, customersCount, buyersCount }: {
  propertiesCount: number
  agentsCount: number
  customersCount: number
  buyersCount?: number | null
}) {
  const cards: Array<[string, number]> = [
    ['Properties', propertiesCount],
    ['Active agent accounts', agentsCount],
    ['Registered members', customersCount],
  ]
  if (typeof buyersCount === 'number') cards.push(['Buyers', buyersCount])

  return (
    <Row>
      {cards.map(([title, count]) => (
        <Col md={cards.length === 4 ? 3 : 4} key={title}>
          <Card><CardBody><p className="text-muted mb-2">{title}</p><strong className="fs-4">{count.toLocaleString('en-US')}</strong></CardBody></Card>
        </Col>
      ))}
    </Row>
  )
}
