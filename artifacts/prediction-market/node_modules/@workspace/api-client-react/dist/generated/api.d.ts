import type { QueryKey, UseMutationOptions, UseMutationResult, UseQueryOptions, UseQueryResult } from "@tanstack/react-query";
import type { ConfirmPositionBody, CreateMarketBody, GetMarketPositions200, GetNotificationPreferencesParams, GetNotifications200, GetNotificationsParams, GetRecentActivity200, GetRecentActivityParams, GetTrendingMarkets200, GetTrendingMarketsParams, HealthStatus, ListMarkets200, ListMarketsParams, ListPositions200, ListPositionsParams, MarkAllNotificationsReadBody, MarkReadBody, Market, MarketplaceStats, NotificationPreferences, PlacePositionBody, Position, ResolveMarketBody, RetryMarketPayout200, UpdatePreferencesBody } from "./api.schemas";
import { customFetch } from "../custom-fetch";
import type { ErrorType, BodyType } from "../custom-fetch";
type AwaitedInput<T> = PromiseLike<T> | T;
type Awaited<O> = O extends AwaitedInput<infer T> ? T : never;
type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];
/**
 * @summary Health check
 */
export declare const getHealthCheckUrl: () => string;
export declare const healthCheck: (options?: RequestInit) => Promise<HealthStatus>;
export declare const getHealthCheckQueryKey: () => readonly ["/api/healthz"];
export declare const getHealthCheckQueryOptions: <TData = Awaited<ReturnType<typeof healthCheck>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData> & {
    queryKey: QueryKey;
};
export type HealthCheckQueryResult = NonNullable<Awaited<ReturnType<typeof healthCheck>>>;
export type HealthCheckQueryError = ErrorType<unknown>;
/**
 * @summary Health check
 */
export declare function useHealthCheck<TData = Awaited<ReturnType<typeof healthCheck>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
/**
 * @summary List all prediction markets
 */
export declare const getListMarketsUrl: (params?: ListMarketsParams) => string;
export declare const listMarkets: (params?: ListMarketsParams, options?: RequestInit) => Promise<ListMarkets200>;
export declare const getListMarketsQueryKey: (params?: ListMarketsParams) => readonly ["/api/markets", ...ListMarketsParams[]];
export declare const getListMarketsQueryOptions: <TData = Awaited<ReturnType<typeof listMarkets>>, TError = ErrorType<unknown>>(params?: ListMarketsParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listMarkets>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listMarkets>>, TError, TData> & {
    queryKey: QueryKey;
};
export type ListMarketsQueryResult = NonNullable<Awaited<ReturnType<typeof listMarkets>>>;
export type ListMarketsQueryError = ErrorType<unknown>;
/**
 * @summary List all prediction markets
 */
export declare function useListMarkets<TData = Awaited<ReturnType<typeof listMarkets>>, TError = ErrorType<unknown>>(params?: ListMarketsParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listMarkets>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
/**
 * @summary Create a new prediction market
 */
export declare const getCreateMarketUrl: () => string;
export declare const createMarket: (createMarketBody: CreateMarketBody, options?: RequestInit) => Promise<Market>;
export declare const getCreateMarketMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createMarket>>, TError, {
        data: BodyType<CreateMarketBody>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof createMarket>>, TError, {
    data: BodyType<CreateMarketBody>;
}, TContext>;
export type CreateMarketMutationResult = NonNullable<Awaited<ReturnType<typeof createMarket>>>;
export type CreateMarketMutationBody = BodyType<CreateMarketBody>;
export type CreateMarketMutationError = ErrorType<void>;
/**
 * @summary Create a new prediction market
 */
export declare const useCreateMarket: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createMarket>>, TError, {
        data: BodyType<CreateMarketBody>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof createMarket>>, TError, {
    data: BodyType<CreateMarketBody>;
}, TContext>;
/**
 * @summary Get a single prediction market
 */
export declare const getGetMarketUrl: (id: string) => string;
export declare const getMarket: (id: string, options?: RequestInit) => Promise<Market>;
export declare const getGetMarketQueryKey: (id: string) => readonly [`/api/markets/${string}`];
export declare const getGetMarketQueryOptions: <TData = Awaited<ReturnType<typeof getMarket>>, TError = ErrorType<void>>(id: string, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getMarket>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getMarket>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetMarketQueryResult = NonNullable<Awaited<ReturnType<typeof getMarket>>>;
export type GetMarketQueryError = ErrorType<void>;
/**
 * @summary Get a single prediction market
 */
export declare function useGetMarket<TData = Awaited<ReturnType<typeof getMarket>>, TError = ErrorType<void>>(id: string, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getMarket>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
/**
 * @summary Resolve a market with an outcome
 */
export declare const getResolveMarketUrl: (id: string) => string;
export declare const resolveMarket: (id: string, resolveMarketBody: ResolveMarketBody, options?: RequestInit) => Promise<Market>;
export declare const getResolveMarketMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof resolveMarket>>, TError, {
        id: string;
        data: BodyType<ResolveMarketBody>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof resolveMarket>>, TError, {
    id: string;
    data: BodyType<ResolveMarketBody>;
}, TContext>;
export type ResolveMarketMutationResult = NonNullable<Awaited<ReturnType<typeof resolveMarket>>>;
export type ResolveMarketMutationBody = BodyType<ResolveMarketBody>;
export type ResolveMarketMutationError = ErrorType<void>;
/**
 * @summary Resolve a market with an outcome
 */
export declare const useResolveMarket: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof resolveMarket>>, TError, {
        id: string;
        data: BodyType<ResolveMarketBody>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof resolveMarket>>, TError, {
    id: string;
    data: BodyType<ResolveMarketBody>;
}, TContext>;
/**
 * @summary Retry the on-chain payout for a resolved market whose payout failed
 */
export declare const getRetryMarketPayoutUrl: (id: string) => string;
export declare const retryMarketPayout: (id: string, options?: RequestInit) => Promise<RetryMarketPayout200>;
export declare const getRetryMarketPayoutMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof retryMarketPayout>>, TError, {
        id: string;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof retryMarketPayout>>, TError, {
    id: string;
}, TContext>;
export type RetryMarketPayoutMutationResult = NonNullable<Awaited<ReturnType<typeof retryMarketPayout>>>;
export type RetryMarketPayoutMutationError = ErrorType<void>;
/**
 * @summary Retry the on-chain payout for a resolved market whose payout failed
 */
export declare const useRetryMarketPayout: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof retryMarketPayout>>, TError, {
        id: string;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof retryMarketPayout>>, TError, {
    id: string;
}, TContext>;
/**
 * @summary Cancel a market and refund all bettors (admin only)
 */
export declare const getCancelMarketUrl: (id: string) => string;
export declare const cancelMarket: (id: string, options?: RequestInit) => Promise<Market>;
export declare const getCancelMarketMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof cancelMarket>>, TError, {
        id: string;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof cancelMarket>>, TError, {
    id: string;
}, TContext>;
export type CancelMarketMutationResult = NonNullable<Awaited<ReturnType<typeof cancelMarket>>>;
export type CancelMarketMutationError = ErrorType<void>;
/**
 * @summary Cancel a market and refund all bettors (admin only)
 */
export declare const useCancelMarket: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof cancelMarket>>, TError, {
        id: string;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof cancelMarket>>, TError, {
    id: string;
}, TContext>;
/**
 * @summary Get all positions for a market
 */
export declare const getGetMarketPositionsUrl: (id: string) => string;
export declare const getMarketPositions: (id: string, options?: RequestInit) => Promise<GetMarketPositions200>;
export declare const getGetMarketPositionsQueryKey: (id: string) => readonly [`/api/markets/${string}/positions`];
export declare const getGetMarketPositionsQueryOptions: <TData = Awaited<ReturnType<typeof getMarketPositions>>, TError = ErrorType<unknown>>(id: string, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getMarketPositions>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getMarketPositions>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetMarketPositionsQueryResult = NonNullable<Awaited<ReturnType<typeof getMarketPositions>>>;
export type GetMarketPositionsQueryError = ErrorType<unknown>;
/**
 * @summary Get all positions for a market
 */
export declare function useGetMarketPositions<TData = Awaited<ReturnType<typeof getMarketPositions>>, TError = ErrorType<unknown>>(id: string, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getMarketPositions>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
/**
 * @summary List all positions (optionally filtered by wallet address)
 */
export declare const getListPositionsUrl: (params?: ListPositionsParams) => string;
export declare const listPositions: (params?: ListPositionsParams, options?: RequestInit) => Promise<ListPositions200>;
export declare const getListPositionsQueryKey: (params?: ListPositionsParams) => readonly ["/api/positions", ...ListPositionsParams[]];
export declare const getListPositionsQueryOptions: <TData = Awaited<ReturnType<typeof listPositions>>, TError = ErrorType<unknown>>(params?: ListPositionsParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listPositions>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listPositions>>, TError, TData> & {
    queryKey: QueryKey;
};
export type ListPositionsQueryResult = NonNullable<Awaited<ReturnType<typeof listPositions>>>;
export type ListPositionsQueryError = ErrorType<unknown>;
/**
 * @summary List all positions (optionally filtered by wallet address)
 */
export declare function useListPositions<TData = Awaited<ReturnType<typeof listPositions>>, TError = ErrorType<unknown>>(params?: ListPositionsParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listPositions>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
/**
 * @summary Place a bet (position) on a market
 */
export declare const getPlacePositionUrl: () => string;
export declare const placePosition: (placePositionBody: PlacePositionBody, options?: RequestInit) => Promise<Position>;
export declare const getPlacePositionMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof placePosition>>, TError, {
        data: BodyType<PlacePositionBody>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof placePosition>>, TError, {
    data: BodyType<PlacePositionBody>;
}, TContext>;
export type PlacePositionMutationResult = NonNullable<Awaited<ReturnType<typeof placePosition>>>;
export type PlacePositionMutationBody = BodyType<PlacePositionBody>;
export type PlacePositionMutationError = ErrorType<void>;
/**
 * @summary Place a bet (position) on a market
 */
export declare const usePlacePosition: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof placePosition>>, TError, {
        data: BodyType<PlacePositionBody>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof placePosition>>, TError, {
    data: BodyType<PlacePositionBody>;
}, TContext>;
/**
 * @summary Confirm a pending bet with its on-chain transaction hash
 */
export declare const getConfirmPositionUrl: (id: string) => string;
export declare const confirmPosition: (id: string, confirmPositionBody: ConfirmPositionBody, options?: RequestInit) => Promise<Position>;
export declare const getConfirmPositionMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof confirmPosition>>, TError, {
        id: string;
        data: BodyType<ConfirmPositionBody>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof confirmPosition>>, TError, {
    id: string;
    data: BodyType<ConfirmPositionBody>;
}, TContext>;
export type ConfirmPositionMutationResult = NonNullable<Awaited<ReturnType<typeof confirmPosition>>>;
export type ConfirmPositionMutationBody = BodyType<ConfirmPositionBody>;
export type ConfirmPositionMutationError = ErrorType<void>;
/**
 * @summary Confirm a pending bet with its on-chain transaction hash
 */
export declare const useConfirmPosition: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof confirmPosition>>, TError, {
        id: string;
        data: BodyType<ConfirmPositionBody>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof confirmPosition>>, TError, {
    id: string;
    data: BodyType<ConfirmPositionBody>;
}, TContext>;
/**
 * @summary Get marketplace overview stats
 */
export declare const getGetStatsUrl: () => string;
export declare const getStats: (options?: RequestInit) => Promise<MarketplaceStats>;
export declare const getGetStatsQueryKey: () => readonly ["/api/stats/overview"];
export declare const getGetStatsQueryOptions: <TData = Awaited<ReturnType<typeof getStats>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getStats>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getStats>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetStatsQueryResult = NonNullable<Awaited<ReturnType<typeof getStats>>>;
export type GetStatsQueryError = ErrorType<unknown>;
/**
 * @summary Get marketplace overview stats
 */
export declare function useGetStats<TData = Awaited<ReturnType<typeof getStats>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getStats>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
/**
 * @summary Get trending markets by activity
 */
export declare const getGetTrendingMarketsUrl: (params?: GetTrendingMarketsParams) => string;
export declare const getTrendingMarkets: (params?: GetTrendingMarketsParams, options?: RequestInit) => Promise<GetTrendingMarkets200>;
export declare const getGetTrendingMarketsQueryKey: (params?: GetTrendingMarketsParams) => readonly ["/api/stats/trending", ...GetTrendingMarketsParams[]];
export declare const getGetTrendingMarketsQueryOptions: <TData = Awaited<ReturnType<typeof getTrendingMarkets>>, TError = ErrorType<unknown>>(params?: GetTrendingMarketsParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getTrendingMarkets>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getTrendingMarkets>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetTrendingMarketsQueryResult = NonNullable<Awaited<ReturnType<typeof getTrendingMarkets>>>;
export type GetTrendingMarketsQueryError = ErrorType<unknown>;
/**
 * @summary Get trending markets by activity
 */
export declare function useGetTrendingMarkets<TData = Awaited<ReturnType<typeof getTrendingMarkets>>, TError = ErrorType<unknown>>(params?: GetTrendingMarketsParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getTrendingMarkets>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
/**
 * @summary Get recent marketplace activity feed
 */
export declare const getGetRecentActivityUrl: (params?: GetRecentActivityParams) => string;
export declare const getRecentActivity: (params?: GetRecentActivityParams, options?: RequestInit) => Promise<GetRecentActivity200>;
export declare const getGetRecentActivityQueryKey: (params?: GetRecentActivityParams) => readonly ["/api/stats/activity", ...GetRecentActivityParams[]];
export declare const getGetRecentActivityQueryOptions: <TData = Awaited<ReturnType<typeof getRecentActivity>>, TError = ErrorType<unknown>>(params?: GetRecentActivityParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getRecentActivity>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getRecentActivity>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetRecentActivityQueryResult = NonNullable<Awaited<ReturnType<typeof getRecentActivity>>>;
export type GetRecentActivityQueryError = ErrorType<unknown>;
/**
 * @summary Get recent marketplace activity feed
 */
export declare function useGetRecentActivity<TData = Awaited<ReturnType<typeof getRecentActivity>>, TError = ErrorType<unknown>>(params?: GetRecentActivityParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getRecentActivity>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
/**
 * @summary Get notifications for a wallet address
 */
export declare const getGetNotificationsUrl: (params: GetNotificationsParams) => string;
export declare const getNotifications: (params: GetNotificationsParams, options?: RequestInit) => Promise<GetNotifications200>;
export declare const getGetNotificationsQueryKey: (params?: GetNotificationsParams) => readonly ["/api/notifications", ...GetNotificationsParams[]];
export declare const getGetNotificationsQueryOptions: <TData = Awaited<ReturnType<typeof getNotifications>>, TError = ErrorType<unknown>>(params: GetNotificationsParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getNotifications>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getNotifications>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetNotificationsQueryResult = NonNullable<Awaited<ReturnType<typeof getNotifications>>>;
export type GetNotificationsQueryError = ErrorType<unknown>;
/**
 * @summary Get notifications for a wallet address
 */
export declare function useGetNotifications<TData = Awaited<ReturnType<typeof getNotifications>>, TError = ErrorType<unknown>>(params: GetNotificationsParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getNotifications>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
/**
 * @summary Mark specific notifications as read
 */
export declare const getMarkNotificationsReadUrl: () => string;
export declare const markNotificationsRead: (markReadBody: MarkReadBody, options?: RequestInit) => Promise<void>;
export declare const getMarkNotificationsReadMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof markNotificationsRead>>, TError, {
        data: BodyType<MarkReadBody>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof markNotificationsRead>>, TError, {
    data: BodyType<MarkReadBody>;
}, TContext>;
export type MarkNotificationsReadMutationResult = NonNullable<Awaited<ReturnType<typeof markNotificationsRead>>>;
export type MarkNotificationsReadMutationBody = BodyType<MarkReadBody>;
export type MarkNotificationsReadMutationError = ErrorType<unknown>;
/**
 * @summary Mark specific notifications as read
 */
export declare const useMarkNotificationsRead: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof markNotificationsRead>>, TError, {
        data: BodyType<MarkReadBody>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof markNotificationsRead>>, TError, {
    data: BodyType<MarkReadBody>;
}, TContext>;
/**
 * @summary Mark all notifications as read for a wallet
 */
export declare const getMarkAllNotificationsReadUrl: () => string;
export declare const markAllNotificationsRead: (markAllNotificationsReadBody: MarkAllNotificationsReadBody, options?: RequestInit) => Promise<void>;
export declare const getMarkAllNotificationsReadMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof markAllNotificationsRead>>, TError, {
        data: BodyType<MarkAllNotificationsReadBody>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof markAllNotificationsRead>>, TError, {
    data: BodyType<MarkAllNotificationsReadBody>;
}, TContext>;
export type MarkAllNotificationsReadMutationResult = NonNullable<Awaited<ReturnType<typeof markAllNotificationsRead>>>;
export type MarkAllNotificationsReadMutationBody = BodyType<MarkAllNotificationsReadBody>;
export type MarkAllNotificationsReadMutationError = ErrorType<unknown>;
/**
 * @summary Mark all notifications as read for a wallet
 */
export declare const useMarkAllNotificationsRead: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof markAllNotificationsRead>>, TError, {
        data: BodyType<MarkAllNotificationsReadBody>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof markAllNotificationsRead>>, TError, {
    data: BodyType<MarkAllNotificationsReadBody>;
}, TContext>;
/**
 * @summary Get notification preferences for a wallet
 */
export declare const getGetNotificationPreferencesUrl: (params: GetNotificationPreferencesParams) => string;
export declare const getNotificationPreferences: (params: GetNotificationPreferencesParams, options?: RequestInit) => Promise<NotificationPreferences>;
export declare const getGetNotificationPreferencesQueryKey: (params?: GetNotificationPreferencesParams) => readonly ["/api/notifications/preferences", ...GetNotificationPreferencesParams[]];
export declare const getGetNotificationPreferencesQueryOptions: <TData = Awaited<ReturnType<typeof getNotificationPreferences>>, TError = ErrorType<unknown>>(params: GetNotificationPreferencesParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getNotificationPreferences>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getNotificationPreferences>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetNotificationPreferencesQueryResult = NonNullable<Awaited<ReturnType<typeof getNotificationPreferences>>>;
export type GetNotificationPreferencesQueryError = ErrorType<unknown>;
/**
 * @summary Get notification preferences for a wallet
 */
export declare function useGetNotificationPreferences<TData = Awaited<ReturnType<typeof getNotificationPreferences>>, TError = ErrorType<unknown>>(params: GetNotificationPreferencesParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getNotificationPreferences>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
/**
 * @summary Update notification preferences for a wallet
 */
export declare const getUpdateNotificationPreferencesUrl: () => string;
export declare const updateNotificationPreferences: (updatePreferencesBody: UpdatePreferencesBody, options?: RequestInit) => Promise<NotificationPreferences>;
export declare const getUpdateNotificationPreferencesMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateNotificationPreferences>>, TError, {
        data: BodyType<UpdatePreferencesBody>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof updateNotificationPreferences>>, TError, {
    data: BodyType<UpdatePreferencesBody>;
}, TContext>;
export type UpdateNotificationPreferencesMutationResult = NonNullable<Awaited<ReturnType<typeof updateNotificationPreferences>>>;
export type UpdateNotificationPreferencesMutationBody = BodyType<UpdatePreferencesBody>;
export type UpdateNotificationPreferencesMutationError = ErrorType<unknown>;
/**
 * @summary Update notification preferences for a wallet
 */
export declare const useUpdateNotificationPreferences: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateNotificationPreferences>>, TError, {
        data: BodyType<UpdatePreferencesBody>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof updateNotificationPreferences>>, TError, {
    data: BodyType<UpdatePreferencesBody>;
}, TContext>;
export {};
//# sourceMappingURL=api.d.ts.map