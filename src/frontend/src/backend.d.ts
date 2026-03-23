import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface Session {
    id: bigint;
    startTime: bigint;
    status: SessionStatus;
    endTime?: bigint;
    tableId: bigint;
    durationMinutes?: bigint;
    tableName: string;
    tableType: TableType;
    amount?: bigint;
}
export interface UserProfile {
    name: string;
}
export interface Table {
    id: bigint;
    active: boolean;
    name: string;
    tableType: TableType;
}
export enum SessionStatus {
    active = "active",
    completed = "completed"
}
export enum TableType {
    pool = "pool",
    snooker = "snooker"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    addTable(name: string, tableType: TableType): Promise<bigint>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    deleteTable(id: bigint): Promise<void>;
    editTable(id: bigint, name: string, tableType: TableType): Promise<void>;
    endSession(sessionId: bigint): Promise<void>;
    getActiveSessions(): Promise<Array<Session>>;
    getAllSessions(): Promise<Array<Session>>;
    getAllTables(): Promise<Array<Table>>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getCompletedSessions(): Promise<Array<Session>>;
    getDailySessions(day: bigint): Promise<Array<Session>>;
    getMostUsedTable(): Promise<Table | null>;
    getPoolRate(): Promise<bigint>;
    getSession(sessionId: bigint): Promise<Session | null>;
    getSessionsByDateRange(startTime: bigint, endTime: bigint): Promise<Array<Session>>;
    getSessionsByTable(tableId: bigint): Promise<Array<Session>>;
    getSnookerRate(): Promise<bigint>;
    getTable(tableId: bigint): Promise<Table | null>;
    getTotalDailyEarnings(day: bigint): Promise<bigint>;
    getTotalRevenue(): Promise<bigint>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    isCallerAdmin(): Promise<boolean>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    setPoolRate(rate: bigint): Promise<void>;
    setSnookerRate(rate: bigint): Promise<void>;
    setTableActive(id: bigint, active: boolean): Promise<void>;
    startSession(tableId: bigint): Promise<bigint>;
}
