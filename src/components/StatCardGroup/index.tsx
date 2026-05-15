import React, { useMemo } from 'react';
import { Card, Statistic, Row, Col } from 'antd';
import { ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';

interface StatItem {
  title: string;
  value: number;
  prefix?: React.ReactNode;
  suffix?: string;
  precision?: number;
  trend?: number;
  color?: string;
}

interface StatCardGroupProps {
  items: StatItem[];
  loading?: boolean;
  colSpan?: number;
}

const StatCardGroup: React.FC<StatCardGroupProps> = React.memo(({ items, loading = false, colSpan = 6 }) => {
  const spanConfig = useMemo(() => {
    const map: Record<number, Record<string, number>> = {
      4: { xs: 24, sm: 12, md: 12, lg: 6 },
      3: { xs: 24, sm: 12, md: 8 },
      2: { xs: 24, sm: 12 },
      6: { xs: 24, sm: 12, md: 8, lg: 6 },
    };
    return map[colSpan] || { xs: 24, sm: 12, md: 12, lg: colSpan };
  }, [colSpan]);

  return (
    <Row gutter={[16, 16]}>
      {items.map((item, index) => (
        <Col key={index} {...spanConfig}>
          <Card hoverable loading={loading}>
            <Statistic
              title={item.title}
              value={item.value}
              prefix={item.prefix}
              suffix={item.suffix}
              precision={item.precision}
              valueStyle={{
                color: item.color || (item.trend !== undefined
                  ? item.trend >= 0 ? '#3f8600' : '#cf1322'
                  : undefined),
              }}
              formatter={(value) => {
                if (item.trend !== undefined) {
                  return (
                    <span>
                      {item.trend >= 0 ? <ArrowUpOutlined /> : <ArrowDownOutlined />} {value}
                    </span>
                  );
                }
                return value;
              }}
            />
          </Card>
        </Col>
      ))}
    </Row>
  );
});

StatCardGroup.displayName = 'StatCardGroup';
export default StatCardGroup;
