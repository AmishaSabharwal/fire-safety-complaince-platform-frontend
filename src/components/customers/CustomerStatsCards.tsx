import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import {
  Building2,
  Package,
  ClipboardCheck,
  FileText,
  ShieldCheck,
} from "lucide-react";
import { listBuildingSurveys } from "@/services/surveys";
import { listQuotations } from "@/services/quotations";
import { api } from "@/lib/api";

interface CustomerStatsCardsProps {
  customerId: string;
  buildingIds: string[];
}

export const CustomerStatsCards = ({
  customerId,
  buildingIds,
}: CustomerStatsCardsProps) => {
  const { data: stats } = useQuery({
    queryKey: ["customer-stats", customerId, buildingIds],
    queryFn: async () => {
      if (buildingIds.length === 0) {
        return {
          buildings: 0,
          assets: 0,
          surveys: 0,
          quotationTotal: 0,
          complianceRate: 0,
        };
      }

      // Fetch asset counts and compliance
      let totalAssets = 0;
      let compliantCount = 0;
      try {
        const statsRes = await api.get<{ data: any }>("/api/assets/stats/", {
          floor__building__customer: customerId,
        });
        const statsData = statsRes.data || statsRes;
        totalAssets = statsData.total || 0;
        compliantCount = statsData.compliant || 0;
      } catch {
        // Ignore errors for individual buildings
      }
      const complianceRate =
        totalAssets > 0 ? Math.round((compliantCount / totalAssets) * 100) : 0;

      // Fetch surveys for all buildings
      const allSurveys = await Promise.all(
        buildingIds.map((bid) =>
          listBuildingSurveys({ building: bid }).catch(() => []),
        ),
      );
      const surveyCount = allSurveys.reduce((sum, s) => sum + s.length, 0);

      // Fetch quotations for this customer
      const quotations = await listQuotations({ customer: customerId });
      const quotationTotal =
        quotations?.reduce((sum, q) => sum + Number(q.total_amount), 0) || 0;

      return {
        buildings: buildingIds.length,
        assets: totalAssets,
        surveys: surveyCount,
        quotationTotal,
        complianceRate,
      };
    },
    enabled: true,
  });

  const cards = [
    { label: "Buildings", value: stats?.buildings ?? 0, icon: Building2 },
    { label: "Assets", value: stats?.assets ?? 0, icon: Package },
    { label: "Surveys", value: stats?.surveys ?? 0, icon: ClipboardCheck },
    {
      label: "Compliance",
      value: `${stats?.complianceRate ?? 0}%`,
      icon: ShieldCheck,
    },
    {
      label: "Quoted Value",
      value: `£${(stats?.quotationTotal ?? 0).toLocaleString("en-GB", { minimumFractionDigits: 2 })}`,
      icon: FileText,
    },
  ];

  return (
    <div className="grid gap-4 grid-cols-2 md:grid-cols-5">
      {cards.map((card, index) => {
        const isLast = index === cards.length - 1;
        const shouldSpanOnMobile = isLast && cards.length % 2 === 1;
        return (
          <Card
            key={card.label}
            className={
              shouldSpanOnMobile ? "col-span-2 md:col-span-1" : undefined
            }
          >
            <CardContent className="flex items-center gap-3 p-4">
              <card.icon className="h-8 w-8 text-muted-foreground shrink-0" />
              <div>
                <p className="text-2xl font-bold">{card.value}</p>
                <p className="text-xs text-muted-foreground">{card.label}</p>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};
