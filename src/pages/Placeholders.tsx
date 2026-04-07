import { AppLayout } from "@/components/layout/AppLayout";
import { ComingSoon } from "@/components/common/ComingSoon";

const Placeholder = ({ title }: { title: string }) => {
  return (
    <AppLayout>
      <ComingSoon title={title} />
    </AppLayout>
  );
};

export const Surveys = () => <Placeholder title="Surveys" />;
export const WorkOrders = () => <Placeholder title="Work Orders" />;
export const Reports = () => <Placeholder title="Reports" />;
export const Compliance = () => <Placeholder title="Compliance" />;
export const Analytics = () => <Placeholder title="Analytics" />;
export const Settings = () => <Placeholder title="Settings" />;
