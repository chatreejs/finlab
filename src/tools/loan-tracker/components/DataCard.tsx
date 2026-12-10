import {
  DownloadOutlined,
  ReloadOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import { App, Button, Card, Popconfirm, Space, Typography, Upload } from 'antd';
import dayjs from 'dayjs';
import { useDispatch, useSelector } from 'react-redux';

import { AppDispatch, RootState } from '@config';
import { SAMPLE_LOAN } from '../sample-loan';
import { ILoanState } from '../interfaces';
import { addPlan, getActivePlan, replaceActivePlan } from '../slice';
import { downloadFile } from '@utils';

const { Text } = Typography;

const isLoanState = (value: unknown): value is ILoanState => {
  const loan = value as Partial<ILoanState> | null;
  return (
    !!loan &&
    typeof loan.details?.openingBalance === 'number' &&
    typeof loan.details.firstInstallmentDate === 'string' &&
    [loan.mrr, loan.mrrDiscount, loan.installment, loan.extraPayments].every(
      Array.isArray,
    )
  );
};

/** Backup, restore and reset of the loan data kept in this browser */
const DataCard: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { message } = App.useApp();
  const plan = useSelector((state: RootState) =>
    getActivePlan(state.loanTracker),
  );

  const onImport = async (file: File) => {
    try {
      const data: unknown = JSON.parse(await file.text());
      if (!isLoanState(data)) throw new Error('Not a loan backup');
      // An old backup has no id and a new one has one. Either way the copy gets a new id
      const {
        details,
        mrr,
        mrrDiscount,
        installment,
        extraPayments,
        promotion,
      } = data;
      dispatch(
        addPlan({
          details,
          mrr,
          mrrDiscount,
          installment,
          extraPayments,
          promotion,
        }),
      );
      void message.success(`Imported “${details.name}” as a new plan`);
    } catch {
      void message.error('This file is not a loan backup');
    }
  };

  return (
    <Card title="Data">
      <Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
        Plans are saved in this browser only. Export this plan to back it up or
        move it to another device. Importing a backup adds it as a new plan.
      </Text>
      <Space wrap>
        <Button
          icon={<DownloadOutlined />}
          onClick={() =>
            downloadFile(
              JSON.stringify(plan, null, 2),
              `${plan.details.name.replace(/[^\w-]+/g, '-')}-${dayjs().format('YYYY-MM-DD')}.json`,
              'application/json',
            )
          }
        >
          Export plan
        </Button>
        <Upload
          accept="application/json,.json"
          showUploadList={false}
          beforeUpload={(file) => {
            void onImport(file);
            return false;
          }}
        >
          <Button icon={<UploadOutlined />}>Import plan</Button>
        </Upload>
        <Popconfirm
          title="Replace this plan's settings with the sample?"
          okText="Reset"
          okButtonProps={{ danger: true }}
          onConfirm={() => dispatch(replaceActivePlan(SAMPLE_LOAN))}
        >
          <Button danger icon={<ReloadOutlined />}>
            Reset plan to sample
          </Button>
        </Popconfirm>
      </Space>
    </Card>
  );
};

export default DataCard;
