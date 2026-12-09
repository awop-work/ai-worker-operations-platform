# review-r7-analysis-child-containment-capability 実行Summary

- Task: review-r7-analysis-child-containment-capability
- Worker: slot-2
- Attempt: e75dfb80-0c05-4980-9b01-4e12d84285df
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T11:03:55.943Z

## 実行結果

指定範囲で確認できる通常のRust Runnerには、初期分析の各プロデューサーについて子孫の不在を証明する予防的な境界は見当たりません。静的解析器とGitの実行内容を完全には追跡できないため、子プロセスを生成しないとも断定できません。

## 変更Path

- なし

## 検証

- 指定されたローカルソースと要件の読み取り専用調査: 実施。コード変更、テスト実行、外部接続は行っていません。

## Findings

- 報告（未検証）: 観察 — 静的解析器: crates/awop-runner/src/runtime/initial_analysis.rs:49-76は固定App bundle内のNodeとbridge.jsを選び、crates/awop-runner/src/analysis/legacy_typescript.rs:110-129は引数をbridgeのパスだけにして、ソース文字列とファイル一覧をJSONで標準入力に渡します。analyzers/typescript/bridge.ts:1-18はstatic-code-graphをimportして呼び出します。bridge自体にshell-outは見当たりませんが、import先src/initial-analysis/static-code-graph.tsと同梱TypeScript本体は指定read scope外です。これらのexec、worker、native addon、動的スクリプト実行を監査していないため、解析経路全体で子を作らないとは証明できません。
- 報告（未検証）: 観察 — 固定Git: crates/awop-runner/src/analysis/git_snapshot.rs:38-108は/usr/bin/gitで限定されたrev-parse、ls-tree、showを実行し、protocol.allow=never、core.fsmonitor=false、showの--no-ext-diffと--no-textconvを指定します。process_io.rs:57-58はRunner側でshellを介さない固定argv実行を示します。ただしGit自身とrepository設定が呼び出し得る内部経路の網羅的証拠はなく、これらの引数だけではGitによる子プロセス生成の不可能性を証明できません。Git実行はobserverにNoneを渡します。
- 報告（未検証）: 観察 — 意味解析: crates/awop-runner/src/analysis/initial_impact.rs:25-60,147-196は任意のsemantic SupervisorとしてCodex CLIを起動し、Claude Codeはこの経路で拒否します。CLIの内部実装は指定範囲にないため、そのexec、worker、native addon、スクリプト、shell-outや子孫の挙動は未確認です。プロンプト上の指示はOSによる生成禁止の根拠にはなりません。
- 報告（未検証）: 観察 — 固定資産の限界: .nvmrcはNode 24.22.3を示します。xtask/src/assemble.rs:75-97,130-149,182-209はNodeのversion・platform・architecture、CA、TypeScript package versionを検査し、bridge、static-code-graph、TypeScriptを配布物に組み込みます。xtask/src/source.rs:9-28,50-65は固定Node archiveのhashと配布Nodeの照合を行います。xtask/src/verify.rsとsign.rsは実装をscope外のrelease crateへ委譲するため、署名済みasset policyの全体や実行時署名検証は確認できません。固定versionや署名は、検証済みコードの子生成禁止や、子による新規session作成禁止をそれ自体では証明しません。
- 報告（未検証）: 観察 — 起動と停止: crates/awop-runner/src/process/supervisor.rs:112-147は新しいsessionを作り、process_io.rs:199-227は環境を再構成しますが、確認した起動経路に子生成禁止の設定はありません。process_io.rs:245-246,294-315はcancel時に元のgroup ownerで停止処理へ進みます。supervisor.rs:379-394,410-455は所有groupにTERM/KILLを送り、観測不能時はrelease blockerにします。groupの消滅やpipe EOFは、group外に離脱した子孫が存在しない証拠にはなりません。
- 報告（未検証）: 観察 — 既存VM境界: crates/awop-runner/src/security/vm_boundary.rs:223-239,267-276はtestOnly fixtureとREPOSITORY_COMMANDに限定され、vm_native_host.rs:113-114もtest-only hostと記載します。指定範囲には、この境界を通常の初期分析プロデューサーに適用する経路は確認できません。specのdocs/adr/0003-local-runner-safety-boundary.md:59-62,172-174も、親のみの停止や未確定のsandboxを十分な根拠とせず、実証可能な隔離方式と子孫への継承証拠を求めています。
- 報告（未検証）: 提案 — 最小の次段階: まず固定静的解析器の実際のbuild成果物、import先、固定Node・TypeScriptの対象versionについて、実行時に到達可能なexec、worker、addon、動的コード、shell-out経路を限定して監査し、対象資産の同一性と結び付ける。その監査だけで生成不能を示せない場合は、対応macOS・通常Runner・署名済み配布物において、生成を予防するか全子孫を逃さず所有できる境界とその継承を、適用前失敗を含めて実証する必要があります。固定GitとCodex CLIにも同じ所有・継承の証拠が必要です。
- 報告（未検証）: 提案 — cancel semantics: 既存の事前cancel拒否、所有groupへの停止、未確認時のrelease blockerを維持し、所有を証明できないPIDへのsignalや、空の完全観測を仮定したSafeStopを追加しないでください。検証では正常完了、cancel、子・孫の離脱、境界適用失敗を対象にし、無関係なprocessが停止されないことも確認します。

## Follow-up

- 静的解析器の到達可能なコードを確定するため、指定read scope外のsrc/initial-analysis/static-code-graph.ts、実際のbundle成果物、固定NodeとTypeScriptの対象versionのソースまたは同等の監査証拠を提示するか、読み取り範囲を拡張してください。
- 署名済みasset policyを評価するため、xtaskが委譲するawop_runner_releaseのverify/sign実装と、対象配布物の検証済み資産の証拠を指定してください。
- 固定Gitとsemantic CLIについて、実際の対応version、設定条件、および子孫の生成・所有を保証する境界の証拠を指定してください。
