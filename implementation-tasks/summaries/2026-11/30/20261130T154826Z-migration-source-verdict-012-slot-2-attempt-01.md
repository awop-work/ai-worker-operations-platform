# migration-source-verdict-012 実行Summary

- Task: migration-source-verdict-012
- Worker: slot-2
- Attempt: cfd7fb0a-322d-4101-a127-cf0c61ba0101
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T15:48:26.686Z

## 実行結果

固定版 84ab9b8 と f25d5bc のソースを比較した。配布 Runner の通常起動から初期解析への接続は確認できたが、汎用 Draft API の分岐と配布 bridge の実体については同等性を確定できないため保留とした。旧 Supervisor の新規提案生成は配布経路に見当たらない。

## 変更Path

- なし

## 検証

- git cat-file、git ls-tree、git show、git grep（指定 SHA、read scope 内）: 両 commit を参照し、旧13ファイルと配布側の対応候補・呼出元を静的に調査。製品やテストは実行していない。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/analysis/analysis-draft-input.ts:4 | 配布:crates/awop-runner/src/analysis/draft.rs:16、crates/awop-runner/src/analysis/handler.rs:93 | 旧は plain object、own data property、未知フィールド、opaque text を検査する。配布経路は JSON と protocol parser を使うが、旧の汎用 API における accessor・prototype・未知フィールドの全拒否条件と同等かは未照合。protocol parser の固定版実装と入力境界の証拠が必要。
- 報告（未検証）: 2 | 一部欠落 | 旧:src/analysis/analysis-draft-message.ts:122、src/analysis/analysis-draft-message.ts:176 | 配布:crates/awop-runner/src/transport/initial_analysis.rs:182、crates/awop-runner/src/runtime/initial_analysis.rs:257 | 旧は session の整合、digest、envelope と scope を作り、operationId・resultId 未指定時は UUID を生成する。配布の初期解析送信は command と session に結び付けた固定 ID を使うが、旧の汎用呼出し・UUID 分岐はこの経路にはない。
- 報告（未検証）: 3 | 一部欠落 | 旧:src/analysis/analysis-draft-parser.ts:191、src/analysis/analysis-draft-parser.ts:438、src/analysis/analysis-draft-parser.ts:793 | 配布:crates/awop-runner/src/analysis/draft.rs:31、crates/awop-runner/src/analysis/draft.rs:176 | 配布は INITIAL の tree・scope・変更の包含を検査し nodes、edges、evidence を作成、保存済み Draft も再検証する。旧 parser は INCREMENTAL／CHANGED_PATHS も受け付けるが、配布 from_snapshot は INITIAL／REPOSITORY のみに限定する。初期解析の handler が from_snapshot を呼ぶ。
- 報告（未検証）: 4 | 一部欠落 | 旧:src/analysis/analysis-draft-transport.ts:7、src/analysis/analysis-draft-transport.ts:22 | 配布:crates/awop-runner/src/transport/initial_analysis.rs:173、crates/awop-runner/src/runtime/initial_analysis.rs:153 | 旧ファイルは Draft の result／TASK_EXECUTE 定数、任意の送信 ID・session と sendResult／send port の型を定義する。配布は初期解析専用 Outbound と production lane で送信するが、旧の汎用 port と任意オプション全体は確認できない。
- 報告（未検証）: 5 | 保留 | 旧:src/initial-analysis/command.ts:70、src/initial-analysis/command.ts:114 | 配布:crates/awop-runner/src/transport/initial_analysis.rs:64、crates/awop-runner/src/analysis/handler.rs:84 | 配布の claim parser は session、runner、generation、scope、raw payload digest を照合し、handler が command を再検証する。旧の task／execution 禁止、許容キー、任意 scope フィールドに関する全分岐が ClaimResponse と protocol parser で同等かは未確定で、その固定版 parser の証拠が必要。
- 報告（未検証）: 6 | 対応確認 | 旧:src/initial-analysis/generic-git-analyzer.ts:141 | 配布:crates/awop-runner/src/analysis/git_snapshot.rs:286、crates/awop-runner/src/analysis/supervisor.rs:47 | 指定 commit と tree を検証し、.env を除外した Git tree・directory・immutable source blob を収集し、件数とサイズを制限する主要経路を確認した。commit 不一致や解析失敗は supervisor と handler が失敗に変換する。静的グラフ内容自体は12で保留。
- 報告（未検証）: 7 | 保留 | 旧:src/initial-analysis/repository-binding.ts:86、src/initial-analysis/repository-binding.ts:140、src/initial-analysis/repository-binding.ts:189 | 配布:crates/awop-runner/src/analysis/binding.rs:45、crates/awop-runner/src/runtime/initial_analysis.rs:92 | 解析時の binding 解決、session・期限・local root／remote／branch と owner の確認は実行経路にある。旧の登録・登録解除と永続データ互換の全分岐は未照合で、identity/repository binding store の登録・解除経路と旧保存形式の比較が必要。
- 報告（未検証）: 8 | 対応確認 | 旧:src/initial-analysis/result-transport.ts:89 | 配布:crates/awop-runner/src/transport/initial_analysis.rs:205、crates/awop-runner/src/analysis/transport.rs:147 | command に対する result 検証、session と runner の確認、operation／result identity を持つ送信がある。handler から journal 経由で Draft の後に result を送信し、送信成功後のみ通知済みにする。
- 報告（未検証）: 9 | 一部欠落 | 旧:src/initial-analysis/runner.ts:713、src/initial-analysis/runner.ts:795、src/initial-analysis/runner.ts:839 | 配布:crates/awop-runner/src/analysis/handler.rs:84、crates/awop-runner/src/analysis/transport.rs:63 | binding・期限・session の確認、静的解析、progress、journal replay、Draft／result 送信は配布 handler から接続される。旧の任意 Supervisor 提案生成は新規配布 Draft で呼ばれない。旧は Draft 送信失敗時に RESULT_UNCERTAIN を返すが、配布は生成結果を journal に保存してから送信し失敗を Delivery として返す。
- 報告（未検証）: 10 | 未移植 | 旧:src/initial-analysis/semantic-supervisor.ts:45、src/runtime/remote-cancel-production-host.ts:1250 | 配布:crates/awop-runner/src/analysis/supervisor.rs:28、crates/awop-runner/src/analysis/handler.rs:175 | 旧は条件付きで Owner の CLI を起動し、graph metadata から FEATURE／IMPLEMENTS 提案を生成、trace・出力ファイル・privacy を検証して一時領域を削除する。配布の supervisor は静的 snapshot と bridge のみを実行し、新規提案を生成しない。旧 proposal 入り保存 Draft の再検証分岐は draft.rs:207 にあるため、保存済みデータの扱いと新規生成は別である。
- 報告（未検証）: 11 | 保留 | 旧:src/initial-analysis/static-code-graph-worker.ts:14、src/initial-analysis/static-code-graph-worker.ts:26 | 配布:crates/awop-runner/src/analysis/legacy_typescript.rs:55、crates/awop-runner/src/analysis/legacy_typescript.rs:121、crates/awop-runner/src/runtime/initial_analysis.rs:63 | 旧は worker thread で解析し exit／error を検査して terminate する。配布は固定 bundle の Node bridge を別 process で実行し、取消・停止結果を扱う。bridge 内の worker 使用と全終了・失敗分岐の同等性は bridge 実体の証拠が必要。
- 報告（未検証）: 12 | 保留 | 旧:src/initial-analysis/static-code-graph.ts:16、src/initial-analysis/static-code-graph.ts:77、src/initial-analysis/static-code-graph.ts:110 | 配布:crates/awop-runner/src/analysis/legacy_typescript.rs:121、crates/awop-runner/src/runtime/initial_analysis.rs:63、packaging/release.ts:651 | 旧は TypeScript AST と checker から関数、IMPORTS、CALLS、未解決呼出しを生成する。配布は固定 bridge に source と availableFiles を渡すが、調査範囲で bridge.js の生成元とその graph 演算内容を結び付ける証拠を確認できず、同等性は判定できない。
- 報告（未検証）: 13 | 対応確認 | 旧:src/runtime/initial-analysis-production-loop.ts:38 | 配布:crates/awop-runner/src/main.rs:614、crates/awop-runner/src/runtime.rs:1181、crates/awop-runner/src/runtime/initial_analysis.rs:172 | 通常 service 起動が固定 App bundle から設定を構築し、設定と journal がある場合に lane を起動する。lane は現 session で claim し、session・registration・owner を確認して handler に渡す。bundle の必要ファイルがない場合は設定が None となり、この lane は起動しない。

## Follow-up

- 1・5の判定には、固定版 protocol parser の該当実装と入力境界を確認する必要がある。
- 7の判定には、配布側の登録・解除経路と旧 binding 保存形式の互換性を照合する必要がある。
- 11・12の判定には、配布 bridge.js の生成元と同じ snapshot の bundle 内容を確認する必要がある。
