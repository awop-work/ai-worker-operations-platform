# Stagingログイン時のBasic認証

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-11T04:30:49Z

## 実行結果

Stagingの入口でBasic認証を1回入力し、同じブラウザでGitHubログインを終えたら再入力せず参加中のProjectを開けることを、第2リリースの要件に収録した。

## 変更Path

- `requirements-phase-2-draft.md`
- `requirements/15-second-release.md`
- `requirements-draft.md`

## 検証

Stagingの正式チケット、Control PlaneのCaddy設定とGitHubログインの戻り先、Webのログイン入口を照合した。要件3文書のローカル参照338件と空白を確認した。

## Findings

利用者はログイン前後に2回入力を求められた。ローカルの設定では画面とブラウザ向けAPIに同じBasic認証がかかっている。再入力を求めたリクエストは未特定。

## Follow-up

実装時のStaging試験で、入口からProjectを表示するまでにBasic認証の入力が1回で済むことを確認する。
