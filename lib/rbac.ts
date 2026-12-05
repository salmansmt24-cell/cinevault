import type { Role } from "@/lib/auth";
const permissions:Record<Role,string[]>={super_admin:["*"],admin:["media:read","media:create","media:update","media:delete","media:publish","categories:manage","streams:manage","reports:read"],editor:["media:read","media:create","media:update","streams:manage"],manager:["media:read","media:update","media:review","media:publish","media:feature","categories:manage","reports:read"]};
export function can(role:Role,permission:string){return permissions[role].includes("*")||permissions[role].includes(permission);}
export function assertPermission(role:Role,permission:string){if(!can(role,permission))throw new Error("FORBIDDEN");}
