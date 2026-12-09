# review-g1-legacy-conversation-diagnostics 実行Summary

- Task: review-g1-legacy-conversation-diagnostics
- Worker: slot-1
- Attempt: d0960142-3a82-4abb-bfb2-efd731c42a5d
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-07T03:41:27.819Z

## 実行結果

旧TypeScript版 84ab9b8 の公開理由と診断範囲を静的に確認した。Rust配布版 0.2.3 の指定コミットは登録リポジトリに存在せず、版間比較はできなかった。現行ツリーを配布版とは扱っていない。

## 変更Path

- なし

## 検証

- git cat-file -e <commit>^{commit}: 84ab9b8 は存在。3cc981e75aff803506abfd934451b4ef71d10b1d は有効なコミットとして解決できなかった。Gitは一時キャッシュ作成の権限警告も出力した。
- git show / git grep 84ab9b8 -- 指定された src/runtime の範囲: 旧版の会話処理、CLI adapter、診断保存条件を静的に確認。実装やテストは実行していない。

## Findings

- 報告（未検証）: 観察: 旧版 84ab9b8 の会話処理は、Journalの読み出し失敗、既存予約に結果がない場合、予約の失敗・不正な返り値・競合予約の解析失敗、Journal書き込み失敗、Supervisor呼び出しの例外を RUNNER_UNAVAILABLE にまとめる（src/runtime/runner-conversation.ts:899、948、989、1022、1081、1100、1119、1179）。CLI開始時のsession不在と結果送信の失敗も同じ理由になり得る。Web側の結果送信失敗は拒否応答の理由になる（同:1360、1398、1412）。
- 報告（未検証）: 観察: CLI adapterでは、未インストール、利用不可、プロセス失敗・停止、設定や入力の一部の不正、および捕捉された例外が RUNNER_UNAVAILABLE に変換される。実行中の別呼び出しも同理由で停止する。一方、未認証は AUTHENTICATION_FAILED、サイズ・秘密候補・ローカルパス候補・不正出力は PAYLOAD_INVALID に分ける（src/runtime/cli-adapters/local-cli-adapter.ts:615、623、664、727、817、845）。
- 報告（未検証）: 観察: Installed hostは会話CLI providerが設定されている場合に診断observerの作成を試みる（src/runtime/remote-cancel-production-host.ts:891）。state directoryが絶対パスで、現在ユーザー所有・他ユーザー権限なしの実ディレクトリであり、所有権・権限等を満たす設定ファイルに version: 1 と enabled: true の2項目だけが必要。設定不正やI/Oエラーは無言で無効になる（src/runtime/conversation-failure-diagnostics.ts:42、64、78）。
- 報告（未検証）: 観察: 診断行は時刻、operationIdとidempotencyKeyから作る匿名alias、adapter error code、stage、および入力・出力の秘密候補とパス候補の真偽値を保存する。保存対象はadapterの失敗であり、成功は記録しない。段階は AVAILABILITY、CONTEXT、INPUT_SERIALIZATION、PROCESS、OUTPUT_PARSER、PAYLOAD_VALIDATION、FINAL_PAYLOAD_CANDIDATE_CHECK が実際に設定される。STDOUT_CANDIDATE_CHECK は許容stageに列挙されるが、確認したadapter内に設定箇所はない（src/runtime/conversation-failure-diagnostics.ts:9、15、34、48、src/runtime/cli-adapters/local-cli-adapter.ts:623、664、727、751、762、803、848、853）。
- 報告（未検証）: 観察: 空の診断ログだけでは、CLIが起動しなかったことも特定段階を通過しなかったことも証明できない。observer未作成、adapterに達する前や実行中競合での停止、成功、保存時の検証・権限・I/O失敗、非同期書き込み未完了があり得る。既存行は保存時に7日以内の有効行へ絞られ、最大64行となる（src/runtime/cli-adapters/local-cli-adapter.ts:845、853、src/runtime/conversation-failure-diagnostics.ts:27、48、97、105、117）。
- 報告（未検証）: 未解決: Rust配布版 0.2.3 の既存診断と会話安全停止の差は、指定原本がないため判定不能。過去の結果や空ログから要件違反とは断定できない。

## Follow-up

- 版間比較が必要な場合は、Rust配布版 0.2.3 に対応するコミット原本を登録リポジトリで参照可能にするか、その原本を提供してください。
