import { useQuery } from "@tanstack/react-query";
import {
  getListProductsQueryOptions,
  getListBranchesQueryOptions,
  getListSuppliersQueryOptions,
  getListUsersQueryOptions,
  getGetCurrentUserQueryOptions,
  getListInventoryMovementsQueryOptions,
  getListSalesQueryOptions,
  getGetSaleQueryOptions,
  getGetExpiryAlertsQueryOptions,
  getGetLowStockAlertsQueryOptions,
  getGetDashboardSummaryQueryOptions,
  getGetSalesChartQueryOptions,
  getGetTopProductsQueryOptions,
  getGetCategoryBreakdownQueryOptions,
  getGetProductByBarcodeQueryOptions,
  getListProductsQueryKey,
  getListBranchesQueryKey,
  getListSuppliersQueryKey,
  getListUsersQueryKey,
  getGetCurrentUserQueryKey,
  getListInventoryMovementsQueryKey,
  getListSalesQueryKey,
  getGetSaleQueryKey,
  getGetExpiryAlertsQueryKey,
  getGetLowStockAlertsQueryKey,
  getGetDashboardSummaryQueryKey,
  getGetSalesChartQueryKey,
  getGetTopProductsQueryKey,
  getGetCategoryBreakdownQueryKey,
  getGetProductByBarcodeQueryKey,
} from "@workspace/api-client-react";

export type ListProductsParams = Parameters<typeof getListProductsQueryOptions>[0];
export type ListInventoryParams = Parameters<typeof getListInventoryMovementsQueryOptions>[0];
export type ListSalesParams = Parameters<typeof getListSalesQueryOptions>[0];
export type GetExpiryAlertsParams = Parameters<typeof getGetExpiryAlertsQueryOptions>[0];
export type GetLowStockAlertsParams = Parameters<typeof getGetLowStockAlertsQueryOptions>[0];
export type GetDashboardSummaryParams = Parameters<typeof getGetDashboardSummaryQueryOptions>[0];
export type GetSalesChartParams = Parameters<typeof getGetSalesChartQueryOptions>[0];
export type GetTopProductsParams = Parameters<typeof getGetTopProductsQueryOptions>[0];
export type GetCategoryBreakdownParams = Parameters<typeof getGetCategoryBreakdownQueryOptions>[0];

export function useListProducts(params?: ListProductsParams) {
  return useQuery(getListProductsQueryOptions(params));
}

export function useListBranches() {
  return useQuery(getListBranchesQueryOptions());
}

export function useListSuppliers() {
  return useQuery(getListSuppliersQueryOptions());
}

export function useListUsers() {
  return useQuery(getListUsersQueryOptions());
}

export function useCurrentUser() {
  return useQuery({
    ...getGetCurrentUserQueryOptions(),
    retry: false,
  });
}

export function useListInventoryMovements(params?: ListInventoryParams) {
  return useQuery(getListInventoryMovementsQueryOptions(params));
}

export function useListSales(params?: ListSalesParams) {
  return useQuery(getListSalesQueryOptions(params));
}

export function useGetSale(id: number) {
  return useQuery({ ...getGetSaleQueryOptions(id), enabled: !!id });
}

export function useExpiryAlerts(params?: GetExpiryAlertsParams) {
  return useQuery(getGetExpiryAlertsQueryOptions(params));
}

export function useLowStockAlerts(params?: GetLowStockAlertsParams) {
  return useQuery(getGetLowStockAlertsQueryOptions(params));
}

export function useDashboardSummary(params?: GetDashboardSummaryParams) {
  return useQuery(getGetDashboardSummaryQueryOptions(params));
}

export function useSalesChart(params?: GetSalesChartParams) {
  return useQuery(getGetSalesChartQueryOptions(params));
}

export function useTopProducts(params?: GetTopProductsParams) {
  return useQuery(getGetTopProductsQueryOptions(params));
}

export function useCategoryBreakdown(params?: GetCategoryBreakdownParams) {
  return useQuery(getGetCategoryBreakdownQueryOptions(params));
}

export function useProductByBarcode(barcode: string) {
  return useQuery({ ...getGetProductByBarcodeQueryOptions(barcode), enabled: !!barcode });
}

export {
  getListProductsQueryKey,
  getListBranchesQueryKey,
  getListSuppliersQueryKey,
  getListUsersQueryKey,
  getGetCurrentUserQueryKey,
  getListInventoryMovementsQueryKey,
  getListSalesQueryKey,
  getGetSaleQueryKey,
  getGetExpiryAlertsQueryKey,
  getGetLowStockAlertsQueryKey,
  getGetDashboardSummaryQueryKey,
  getGetSalesChartQueryKey,
  getGetTopProductsQueryKey,
  getGetCategoryBreakdownQueryKey,
  getGetProductByBarcodeQueryKey,
};
