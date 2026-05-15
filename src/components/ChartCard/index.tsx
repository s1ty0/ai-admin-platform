import React from 'react';
import { Card } from 'antd';
import ReactECharts from 'echarts-for-react';
import type { EChartsOption } from 'echarts';

interface ChartCardProps {
  title?: string;
  option: EChartsOption;
  height?: number;
  loading?: boolean;
  extra?: React.ReactNode;
  style?: React.CSSProperties;
}

const ChartCard: React.FC<ChartCardProps> = React.memo(({
  title,
  option,
  height = 350,
  loading = false,
  extra,
  style,
}) => {
  return (
    <Card title={title} extra={extra} loading={loading} style={style}>
      <ReactECharts
        option={option}
        style={{ height }}
        opts={{ renderer: 'canvas' }}
        notMerge={true}
      />
    </Card>
  );
});

ChartCard.displayName = 'ChartCard';
export default ChartCard;
