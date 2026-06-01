import { useGetFinancialReport } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function Reports() {
  const { data: report, isLoading } = useGetFinancialReport();

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      <h1 className="text-3xl font-bold tracking-tight">Financial Reports</h1>
      
      {isLoading ? (
        <Skeleton className="h-[400px] w-full" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader><CardTitle>Total Revenue</CardTitle></CardHeader>
            <CardContent><p className="text-2xl font-bold">SAR {report?.totalRevenue}</p></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Total Cost</CardTitle></CardHeader>
            <CardContent><p className="text-2xl font-bold">SAR {report?.totalCost}</p></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Net Profit</CardTitle></CardHeader>
            <CardContent><p className="text-2xl font-bold">SAR {report?.netProfit}</p></CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
