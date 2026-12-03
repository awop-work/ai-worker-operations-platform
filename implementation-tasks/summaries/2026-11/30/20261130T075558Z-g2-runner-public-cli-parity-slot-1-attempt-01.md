# g2-runner-public-cli-parity 実行Summary

- Task: g2-runner-public-cli-parity
- Worker: slot-1
- Attempt: 8741cb5e-1de9-4f13-9998-3f053160ccbc
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-30T07:55:58.791Z

## 実行結果

f25d5bc の指定範囲を読み取り専用で照合した。Rust の通常エントリでは、ヘルプに記載された有効なコマンド名はいずれも旧 JS への fallback に到達しない。未定義のトップレベル入力は fallback に到達し、assemble が配置しない main.js を参照する。

## 変更Path

- なし

## 検証

- git rev-parse f25d5bc; git ls-tree and git show f25d5bc for the declared read scope: 対象 commit f25d5bc32fd83dde3bb13ed544780883924e7ff4 の静的調査を実施。Git は一時キャッシュを作成できない警告を出したが、対象 tree の読み取りは成功した。実行テストは行っていない。

## Findings

- 報告（未検証）: 観測: 旧 TS の利用者向けコマンドは help／--help、start、status、runtime-status、ai-agent set／check／status、task list／receive／resume／watch／answer、chat、conversation --command-json／--command-file、register。根拠は src/runtime/runner-local-control.ts:70-87、src/runtime/main.ts:985-1004、src/runtime/cli.ts:685-777、src/runtime/runner-cli-chat.ts:94-125、crates/awop-runner/src/runtime/help.txt:3-55。TS parser はさらに install、reauthenticate、unregister、task finalize を受け付ける（src/runtime/cli.ts:703-777）。
- 報告（未検証）: 観測: Rust は help を直接表示し、install と unregister を先に処理する。register／reauthenticate は pairing parser、task の list／receive／resume／retry-cancel-cleanup／watch／answer／finalize は task handler、chat／conversation は conversation handler、start・ai-agent・status・runtime-status は各 Rust handler にルーティングする（crates/awop-runner/src/main.rs:286-355、428-507、519-535）。unregister は旧実装への fallback ではなく operation unavailable を返す（同:294-300）。
- 報告（未検証）: 観測: Rust 通常エントリの fallback は上記の認識済み mode と app／service 内部 mode を除く入力に限られ、Resources/node/bin/node に Resources/app/dist/src/runtime/main.js を渡す（crates/awop-runner/src/main.rs:97-110、397-417）。assemble のコピー対象には Node と限定された analyzer JS はあるが、この main.js は含まれない（xtask/src/assemble.rs:136-198）。したがって、ヘルプに記載された有効なコマンド名が欠落した main.js に到達する例は、指定範囲の静的調査では見つからない。
- 報告（未検証）: 未定義入力: 未知のトップレベルコマンド、引数なしの Rust runtime 直接起動、余分な引数付き help／--help は fallback に入る。一方、未知の task サブコマンドは fallback 前に unavailable を返す（crates/awop-runner/src/main.rs:286-288、334-350、397-417）。Native Host の引数なし起動は onboarding window に入り、Rust runtime 直接起動とは異なる（native/runner-host.swift:29-33、57-66）。
- 報告（未検証）: 内部形式: service と --app-onboarding-install／update／uninstall／start／register、--app-repository-setup は Rust 側で扱われる。旧 TS の service と app shell も別の内部入口として実装されている（crates/awop-runner/src/main.rs:356-395、400-414、462-475、536-565；src/runtime/main.ts:1515-1568）。task retry-cancel-cleanup／finalize は Rust が認識するが、提示された公開 help には載っていないため、公開文書上の有効コマンドとは別に扱う。
- 報告（未検証）: 限界: 判定はコマンド名と通常エントリの静的ルーティングに限る。各 Rust handler の引数受理、実行結果、旧 TS との機能同等性や実配布物は検証していない。正式要件・ADR・Ticket と Rust handler の実装は指定 read scope 外の依存であり、読み込んでいない。

## Follow-up

- なし
