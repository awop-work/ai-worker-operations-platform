# control-finalizer-browser-outcome-design-review-20261112 実行Summary

- Task: control-finalizer-browser-outcome-design-review-20261112
- Worker: slot-1
- Attempt: d43de0a6-3a9b-4891-81b2-ebf03f409317
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-12T10:33:20.312Z

## 実行結果

指定範囲の調査から、Browser 契約の各境界で明示的な成功・失敗値を返す設計を提案する。認可、決定順序、状態再読、HTTP 分類を維持できるが、既存のブランド付き例外を依存先が送出する挙動の移行方針と、指定範囲外の利用箇所は未確定。

## 変更Path

- なし

## 検証

- 指定されたソース、テスト、Ticket の読み取り: 実施。テスト、DB、Git、外部サービスは使用していない。

## Findings

- 報告（未検証）: 観察: Ticket の受入条件は担当者・権限・CSRF・古い Snapshot の拒否、段階順序、部分完了後の再開を要求する（ai-worker-operations-platform/implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-19-C32-D0-control-finalizer-browser-contract.md:24,34）。Route は POST で CSRF と入力を先に検査し、その後 TASK_EXECUTE と担当者を確認する。GET も認可と担当者を確認する（src/app/api/projects/[projectId]/tasks/[taskId]/finalizer/route-implementation.ts:379,449）。
- 報告（未検証）: 観察: contract の検証関数は厳密な own data property、フィールド、値、段階順、DTO のコピーを検証し、通常の不正値を INPUT_INVALID のブランド付き例外にする。operation の DRAFT_PULL_REQUEST 別名も正規化する。一方、配列へのアクセスなどから想定外の例外が発生する余地があるため、すべての例外を入力不正とみなしてはいけない（src/control-server/workflow/finalizer/finalizer-browser-contract.ts:127,226,245,282,396）。
- 報告（未検証）: 観察: 開始判定の優先順は operation・version の検証、version 不一致、操作権限／Task 状態、steps 数、RUNNING、全完了、最初の未完了段階の safe stop、要求段階の順序である。複数条件が同時に成立してもこの順序で応答が決まる（src/control-server/workflow/finalizer/finalizer-browser-contract.ts:358）。
- 報告（未検証）: 観察: 実 reader は transaction 内で Task、Execution、Snapshot、Runner／Repository Binding、Checkpoint、Command を読み、assignee、generation、状態と結び付きを確認する。Snapshot 読取例外は Snapshot 不在として扱い、他の transaction 例外は一般例外に包む。Command は該当 Snapshot・Execution・generation のものを選び、未完了段階の入力はサーバー側で作る（src/control-server/workflow/finalizer/finalizer-active-execution-read.ts:357,618,633,688,794,991）。
- 報告（未検証）: 観察: composition は reader 不在または reader の一般例外を UNAVAILABLE、正規化のブランド付き不正値を INPUT_INVALID とする。最初の nextStage 不在や段階不一致は SAFE_STOP。実行例外または拒否／非成功時は状態を再読し、その再読が失敗すれば SAFE_STOP。成功時も状態を再読して当該段階の SUCCEEDED を確認してから次へ進み、operationId を次段階へ引き継がない（src/control-server/workflow/finalizer/finalizer-production-composition.ts:612,750）。
- 報告（未検証）: 観察: Browser の明示的エラーは INPUT_INVALID→400、VERSION_CONFLICT／PRECONDITION／IN_PROGRESS／SAFE_STOP→409、UNAVAILABLE→503 に分類される。一般例外は既存の Settings、Task、Safety の判定後、最終的に SAFE_STOP 409 となる。GET／POST の戻り DTO 検証における通常の不正値は INPUT_INVALID 400 だが、想定外の例外は一般例外経路となる（src/app/api/projects/[projectId]/tasks/[taskId]/finalizer/route-implementation.ts:245,398,462）。
- 報告（未検証）: 提案: finalizer-browser-contract.ts で Error family と fail を除き、{ok:true,value} | {ok:false,code} の判別可能な内部結果型を導入する。operation、version、view、state の検証と start decision を結果値に変換し、失敗コードと判定順序を保つ。検証中の未知の例外を一律 INPUT_INVALID に変換しない。
- 報告（未検証）: 提案: finalizer-production-composition.ts では read と start の Browser port を結果値に変更し、正規化の明示的 INPUT_INVALID と reader 例外の UNAVAILABLE を分ける。段階不一致と nextStage 不在を SAFE_STOP の結果値にし、実行後の再読・停止・次段階への進行条件を現状どおり維持する。finalizer-active-execution-read.ts は現在 Browser Error family を生成せず、reader の transaction と安全判定を維持する限り変更は不要である。
- 報告（未検証）: 提案: route-implementation.ts は Browser port の失敗結果だけを固定表で HTTP 分類し、成功 view を引き続き検証する。入力 parser は検証結果の失敗を 400 にし、想定外の例外と既存の Settings／Task／Safety の例外処理は現行の経路に残す。例外に付いた code を Browser の失敗結果として扱わない。
- 報告（未検証）: 必要なテスト: c32 unit の例外ベースの mock と decision assertion を結果値に変更し、全コードの HTTP 分類、重複条件での判定優先順位、DTO・proxy 等の不正値と未知例外を検証する。composition では reader の不正 DTO と例外、実行例外／非成功後の再読成功・失敗、段階不一致、成功確認前の停止、部分完了からの順序と operationId の扱いを検証する。Route の認可・CSRF・非担当者の拒否と、偽装 code を持つ送出例外が明示的 Browser 失敗に昇格しないことも確認する。
- 報告（未検証）: 必要なテスト変更: tests/unit/awop-09-19-c11-finalizer-settings-execution.test.ts:2025 は reader が発行済み Browser 例外を送出すると同一例外が伝播することを確認している。新しい port 契約の明示的失敗を確認するテストに置き換える際、同じテスト内の Automatic family の検証は保持する。

## Follow-up

- 既存の reader または executeTask 依存先がブランド付き Browser 例外を送出した場合、現在はその例外を伝播する。Error family を完全に削除すると、送出例外を信頼しない設計ではこの観測可能な挙動をそのまま維持できない。正当な失敗を依存先の明示的結果値へ移す範囲と、旧例外を想定外例外として扱う移行方針を確認する必要がある。
- 指定された read scope 外の呼び出し元、Ticket が参照する requirements、実 DB Integration Test は確認できていない。実装担当は変更前に許可された範囲を広げて利用箇所と要件を確認し、専用テスト DB を含む必要な Gate を実行すること。
