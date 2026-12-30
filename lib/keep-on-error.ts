// React は <form action> の送信が終わると、エラーを返したときでも、欄を最初の状態に戻す（reset）。
// 書いた内容が消えると困るので、エラーのときだけ止める。
// 使い方：<form action={action} onReset={(e) => keepOnError(e, state.error)}>
export function keepOnError(e: { preventDefault: () => void }, error?: string) {
  if (error) e.preventDefault();
}
