# protocol-conversation-error-boundary-review-20261104 実行Summary

- Task: protocol-conversation-error-boundary-review-20261104
- Worker: slot-2
- Attempt: 481bc77c-e6df-4aab-9659-a5f18cefcaa3
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-04T14:09:25.516Z

## 実行結果

Protocol の conversation Error と Control Plane の受付・HTTP 変換を追跡した。公開 Error コンストラクターの互換性変更は承認済みだが、正常な不正入力と予期しない例外を区別するには、delivery 検証境界で明示的な結果を扱う必要がある。

## 変更Path

- なし

## 検証

- 指定範囲のソース、要件、テストを読み取り専用で調査: 完了。契約の制約に従い、テスト、実装、ネットワーク接続は実行していない。

## Findings

- 報告（未検証）: 【事実】Protocol の runner-api/runner-conversation-contract.ts:413-442 は Error に name と code を付ける公開ファクトリーと、それを投げる内部 relay を定義する。runner-api/runner-protocol-contract.ts:289 と runner-api/index.ts:13 を通じ runner-api と legacy runner-protocol-contract に公開される。package.json は両 entrypoint を配布対象にしている。
- 報告（未検証）: 【事実】Control Plane の src/control-server/request/request-conversation-contract.ts:93-100 は同じ Error の型とファクトリーを Request 名で再公開するが、指定範囲の検索ではその呼び出しは見つからなかった。ほかの型・parser・serializer alias は実際の利用があるため、古い互換性コメントだけを根拠にファイル全体を削除すべきではない。
- 報告（未検証）: 【事実】src/app/api/runner/v1/conversation/route-support.ts:24-67 は任意オブジェクトの code を読み、RUNNER_CONVERSATION_CONTRACT_INVALID を HTTP 400 として返す。未知の例外は固定の REQUEST_CONVERSATION_TRANSPORT_UNAVAILABLE と HTTP 503 に変換する。tests/unit/cli-chat-intake.test.ts:425-440 は偽造可能な {code} を含む汎用マッピングそのものを検証しており、実際の request validation の証拠にはならない。
- 報告（未検証）: 【事実】delivery/route.ts:28-51 とその再公開である results/route.ts は JSON を読み、Protocol の result delivery parser を認証前に直接呼ぶ。通常の不正入力でも Protocol 固有 Error なら 400 だが、parseRunnerConversationResult は一部の検証失敗を code のない組み込み Error で投げるため、現状でも 503 になり得る。JSON 構文エラーも汎用 catch を経て 503 になる。send/route.ts:8-17 はサイズ制限と JSON・command delivery 検証の catch を持ち、失敗を固定コードの 400 にする。
- 報告（未検証）: 【事実】request-conversation-transport.ts:408-430, 620-653 は result を解析し、保存済み command との不一致を RESULT_MISMATCH に変換する。request-plan-control.ts:2387-2447 は不正 delivery を INPUT_INVALID、不一致を STALE に変換し、Project、requester、Runner、Session、restore generation を確認する。requirements/09-interface-and-artifacts.md:111-113 と requirements/03-request-contract.md:70,197 は共通契約と本人・Project 等の認可確認を要求する。
- 報告（未検証）: 【提案・順序】まず Protocol の既存 validator と parser の入力受理・拒否および wire DTO を維持しつつ、delivery の通常の検証失敗を明示的な結果として扱える境界を用意する。既存の validateRunnerConversationResult は catch 全体を INVALID_FORMAT にするため、予期しない例外との区別にそのまま使えない。型 assertion、Error の message・name・code、任意の cause では分類しない。
- 報告（未検証）: 【提案・順序】次に Control Plane の delivery/results でその結果から固定の 400 応答を返し、予期しない例外は既存の安全な 503 経路に残す。認証・binding・認可処理の順序と条件を維持し、send や内部の既存 mismatch/stale 変換も検証する。汎用 mapper から該当 Protocol code の分岐を削除し、他の Error mapping への影響はこの変更の範囲に含めない。
- 報告（未検証）: 【提案・順序】その後、Protocol の公開ファクトリー・装飾・throw-only relay を削除し、必要な失敗箇所は組み込み Error または明示的な検証結果を使う。Control Plane の RequestConversationContractError 型・ファクトリーと import を削除する。既存ファイル内で変更し、再 export 専用ファイルは追加しない。serializer の一律 catch は元の検証失敗も隠すため、不要な中継を外す場合はその影響も検証する。
- 報告（未検証）: 【検証提案】Protocol は tests/runner-protocol-contract.test.ts、tests/repository-impact-analysis.test.ts、tests/boundary-entrypoints.test.ts と公開型検査で、有効・不正入力、result と command の一致、serializer、entrypoint と削除された constructor を確認する。Control Plane は tests/unit/cli-chat-intake.test.ts、awop-09-21-c14-conversation-transport.test.ts、awop-09-21-c2-request-plan-control.test.ts、request-intake-result-ingress.test.ts、および runner 認証境界テストを対象とし、実 delivery/results の不正 JSON・不正 DTO・予期しない例外、認証・binding 失敗、正常・重複・不一致を HTTP 応答まで確認する。最終統合時に Protocol の typecheck、npm test、npm pack --dry-run、Consumer の型検査と diff check が必要。
- 報告（未検証）: 【未解決】公開 constructor と Error の name/code を使う外部 consumer の所在、固定依存先、package release と移行順は指定された読み取り範囲だけでは確定できない。明示的な承認は constructor 互換性の変更を許可するが、HTTP 応答コードまで一律に変更する根拠にはならない。Runner repository と正式 Ticket・ADR は今回の read scope 外であり、互換性証拠と supported version の確認が残る。

## Follow-up

- 実装時に、承認済みの固定 Protocol commit/release と移行対象 consumer を確認し、公開 constructor 削除を release evidence に明記する。
- delivery の各不正入力について、既存の不一致を含む HTTP 400/503 の扱いを受入条件として確定する。
