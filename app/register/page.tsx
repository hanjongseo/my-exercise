"use client"

import Link from "next/link"
import { useActionState } from "react"
import { registerAction } from "@/lib/actions"

export default function RegisterPage() {
  const [state, action, pending] = useActionState(registerAction, undefined)

  return (
    <main className="mx-auto flex min-h-[calc(100vh-70px)] max-w-md items-center px-5 py-10">
      <form action={action} className="w-full rounded-3xl border border-stone-200 bg-white p-7 shadow-sm">
        <h1 className="text-3xl font-black text-stone-950">회원가입</h1>
        <p className="mt-2 text-sm text-stone-500">나만의 운동 기록을 시작합니다.</p>
        {state?.error && (
          <p role="alert" className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {state.error}
          </p>
        )}
        <label className="mt-7 block text-sm font-bold text-stone-700" htmlFor="name">이름</label>
        <input id="name" name="name" required maxLength={50} autoComplete="name" className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-stone-950" />
        <label className="mt-5 block text-sm font-bold text-stone-700" htmlFor="email">이메일</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-stone-950" />
        <label className="mt-5 block text-sm font-bold text-stone-700" htmlFor="password">비밀번호</label>
        <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-stone-950" />
        <button type="submit" disabled={pending} className="mt-6 w-full rounded-xl bg-stone-950 px-4 py-3 font-bold text-white disabled:opacity-60">
          {pending ? "가입 중..." : "가입하기"}
        </button>
        <p className="mt-5 text-center text-sm text-stone-500">
          이미 계정이 있나요? <Link href="/login" className="font-bold text-stone-950 underline">로그인</Link>
        </p>
      </form>
    </main>
  )
}
