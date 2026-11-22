"use client"

import Link from "next/link"
import { useActionState } from "react"
import { loginAction } from "@/lib/actions"

export default function LoginPage() {
  const [state, action, pending] = useActionState(loginAction, undefined)

  return (
    <main className="mx-auto flex min-h-[calc(100vh-70px)] max-w-md items-center px-5 py-10">
      <form action={action} className="w-full rounded-3xl border border-stone-200 bg-white p-7 shadow-sm">
        <h1 className="text-3xl font-black text-stone-950">로그인</h1>
        <p className="mt-2 text-sm text-stone-500">운동 기록을 불러옵니다.</p>
        {state?.error && (
          <p role="alert" className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {state.error}
          </p>
        )}
        <label className="mt-7 block text-sm font-bold text-stone-700" htmlFor="email">이메일</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-stone-950" />
        <label className="mt-5 block text-sm font-bold text-stone-700" htmlFor="password">비밀번호</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-stone-950" />
        <button type="submit" disabled={pending} className="mt-6 w-full rounded-xl bg-stone-950 px-4 py-3 font-bold text-white disabled:opacity-60">
          {pending ? "로그인 중..." : "로그인"}
        </button>
        <p className="mt-5 text-center text-sm text-stone-500">
          계정이 없나요? <Link href="/register" className="font-bold text-stone-950 underline">회원가입</Link>
        </p>
      </form>
    </main>
  )
}
