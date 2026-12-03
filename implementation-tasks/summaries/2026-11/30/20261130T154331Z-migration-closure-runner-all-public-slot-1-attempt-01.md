# migration-closure-runner-all-public 実行Summary

- Task: migration-closure-runner-all-public
- Worker: slot-1
- Attempt: 1502374d-72ba-4650-b66e-b1aec858601f
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T15:43:31.757Z

## 実行結果

固定版の入口を一部調査したが、全操作の比較と既知15項目との重複除去は完了していない。指定されたspecのparityディレクトリは両固定版に存在せず、既知項目を確認できなかった。リポジトリの変更や製品・テストの実行は行っていない。

## 変更Path

- なし

## 検証

- git cat-file -e c4d13d8b^{commit} && git cat-file -e 5745daea^{commit}: specの両固定commitが存在することを確認。
- git ls-tree -r --name-only <spec固定commit> -- docs/migrations/rust/2026-11-30-parity: 両commitとも結果なし。
- git show / git grep: runnerの指定固定版について、CLI、main、GUIの入口を部分的に静的調査。テストは実行していない。

## Findings

- 報告（未検証）: 観察: 旧CLIのparseRunnerCliArgsは、conversation、taskのanswer・finalize・list・receive・resume、status、install、unregister、register、reauthenticateを扱う（84ab9b8:src/runtime/cli.ts:526、:566、:593、:618、:686）。runRunnerShellはさらにconversationのファイル入力、runtime-status、task・chatの常駐サービスへの橋渡しを行う（同:src/runtime/main.ts:977）。runRunnerLocalControlはhelp、start、ai-agentのset・check・statusを扱う（同:src/runtime/runner-local-control.ts:69）。この列挙は入口の一部であり、全操作の照合を意味しない。
- 報告（未検証）: 観察: 旧GUIからの操作として、登録状態取得、サービス開始、インストール、登録、アンインストール、リポジトリ設定が渡される（84ab9b8:native/runner-onboarding.swift:200、:322、:434、:450、:609、:1059）。AI設定画面は選択したプロバイダーのcheckとsetを渡す（同:native/runner-ai-agent.swift:78）。旧mainはserviceと各onboarding引数を分岐する（同:src/runtime/main.ts:1516）。
- 報告（未検証）: 観察: 新版はtaskのlist・receive・resume・retry-cancel-cleanup・watch・answer・finalizeとchat・conversationを選別し、常駐サービスのローカル入口に渡す（f25d5bc:crates/awop-runner/src/main.rs:334、:428）。GUI由来の開始・登録・インストール・アンインストール・リポジトリ設定も分岐がある（同:main.rs:356、:462、:536）。分岐の存在だけでは各操作の動作同等性は確認できない。
- 報告（未検証）: 観察: conversation --command-fileの入力条件は変化している。旧runRunnerShellはreadFileで読み、128 KiBを超える内容を拒否する（84ab9b8:src/runtime/main.ts:985）。新版は通常ファイルであることも要求し、それ以外は読み込みエラーとして終了コード2を返す（f25d5bc:crates/awop-runner/src/main.rs:41、:429）。例えば旧版が読み取れるFIFO入力は新版では拒否される。ただし、この差が既知15項目と重複するかは未確認。
- 報告（未検証）: 観察: unregisterは旧版の登録CLI操作でも無条件に失敗し（84ab9b8:src/runtime/cli.ts:166）、新版でも引数なしでunavailableを返す（f25d5bc:crates/awop-runner/src/main.rs:294）。したがって、この入口の無条件拒否を新規の移行差として数えていない。

## Follow-up

- 既知15項目を含むparity資料について、指定の2固定commitに存在する正しいパス、または資料本文を提供してください。
- 残るCLI引数、通常起動サービスの各ハンドラ、GUI操作の実行経路と配布物の接続を固定版で照合し、各差の旧・新の条件と結果を行番号付きで確定する必要があります。
