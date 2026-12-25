// 관리자 화면 골격 — 권한 확인(requireAdmin) 뒤 데이터를 기다리는 동안 <Suspense> fallback 으로 보여 준다.

import AdminTabs from "./AdminTabs";

export default function AdminSkeleton({ active, email }: { active: "marketing" | "members"; email: string }) {
  const box = "animate-pulse rounded-2xl bg-white/[.07]";
  return (
    <main className="min-h-screen bg-[#0A0A0A] px-4 py-8 text-white sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-6xl">
        <header className="mb-6">
          <h1 className="text-2xl font-black sm:text-3xl">관리자 대시보드</h1>
          <p className="mt-1.5 text-sm text-gray-400">{email} · 모든 시각은 KST 기준입니다</p>
        </header>
        <AdminTabs active={active} />
        <p role="status" className="mb-4 text-sm text-gray-400">
          불러오는 중입니다
        </p>
        <div className={`${box} h-28`} />
        <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`${box} h-40`} />
          ))}
        </div>
        <div className={`${box} mt-4 h-72`} />
      </div>
    </main>
  );
}
