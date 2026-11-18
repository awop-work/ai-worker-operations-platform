# runner-c6-error-outcome-design-review-20261109 実行Summary

- Task: runner-c6-error-outcome-design-review-20261109
- Worker: slot-1
- Attempt: e98d83b0-aaef-4d09-9ac5-bc0d9678d2a2
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-09T03:40:12.818Z

## 実行結果

両方の tagged Error を、信頼できる制御経路で返す固定コード付き結果へ置き換えられる。実装上の Error identity と、Evidence に必要な理由コードを分離する設計を提案する。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- 指定された runner の src・tests と、対象 Ticket・要件の読み取り: 完了。テスト、Git 操作、native build、署名、Keychain、ネットワークは実行していない。

## Findings

- 報告（未検証）: 観察: src/tagged-error.ts は WeakMap で発行済み Error と名前を関連付け、名前や code を模倣した外部 Error を拒否する。利用先は tests/fixtures/awop-05-11-c6-macos-task-boundary/index.ts、synthetic-worktree-driver.ts と tests/unit/functional-boundary-identity.test.ts のみ。
- 報告（未検証）: 観察: probe 側は activation、実行 Gate、入力、署名、Swift build、loopback の失敗を生成する。driver 側は UUID・path 検証、準備済み状態、合成 root、Git 各段階、worktree 内容、marker の失敗を生成する。driver prepare の catch は発行済み失敗を再送し、その他を DRIVER_REPOSITORY_PREPARATION_FAILED に置き換える。index.ts:623 は両 family の発行済み code のみ Evidence に載せ、それ以外を FIXTURE_PROBE_FAILED にする。
- 報告（未検証）: 観察: 理由コードは Evidence と診断に意味がある。HOST_SIGNING_NOT_MEASURED は signing を RELEASE_BLOCKER、HOST_SIGNATURE_STRUCTURE_INVALID は signing と entitlements の両方を RELEASE_BLOCKER にする。一方、integration test:93 の Error prototype、name、列挙順、family identity は現在の実装表現の検査である。activation と Gate の固定コード、既存 root 衝突時の保全、理由コードの安全性、停止不確実時の保持は振る舞いの検査である。
- 報告（未検証）: 観察: index.ts:982-1165 はリソース取得後の失敗を結果に変換し finally で receiver、driver、build root を処理する。Host 起動後は停止を確認するまで fixture data を削除せず、cleanup 失敗時は overall=RELEASE_BLOCKER と FIXTURE_CLEANUP_FAILED を追加する。driver は未所有の衝突 root を削除せず、停止未確認時には削除を延期し、その後の安全な cleanup を可能にする。
- 報告（未検証）: 観察: safeResult は overall=RELEASE_BLOCKER、productionRunner=DISABLED、taskExecutionOsBoundary=UNAVAILABLE と未測定項目を維持する。Host 結果は固定 schema・理由コードを検証して投影され、実測済み Ticket でも Worktree 外 Repository 読取は RELEASE_BLOCKER だった。要件 8.7 と対象 Ticket は未証明の境界を利用可能としないことを要求する。
- 報告（未検証）: 提案: driver の生成と prepare、probe 内の署名準備・loopback 準備・入力検証に、成功値または限定された固定 reason union を返す結果型を使う。Git 段階の失敗は各呼び出し直後に明示的に return し、外部 I/O の catch は固定の一般コードだけを返す。成功値を含む戻り値だけを呼び出し元が分岐し、catch した unknown の name、message、code や結果風の形状を信頼しない。署名失敗の二つの特別な status 分岐は固定 union から維持する。
- 報告（未検証）: 提案: index.ts の資源取得後は明示的な失敗結果を同じ処理領域で Evidence に変換し、早期 return で最終 cleanup 診断の合成を飛ばさない。予期しない例外は FIXTURE_PROBE_FAILED とし、既存の finally、停止判定、所有権検査、診断更新、native Host schema と投影を維持する。driver が部分準備後に失敗した場合も生成済み driver を保持して cleanup に渡す。
- 報告（未検証）: 変更対象: tests/fixtures/awop-05-11-c6-macos-task-boundary/index.ts と synthetic-worktree-driver.ts、両 API の直接利用者である tests/integration/awop-05-11-c6-macos-task-boundary.test.ts。全参照を置換すれば src/tagged-error.ts は未使用となり削除できる。tests/unit/functional-boundary-identity.test.ts は tagged Error のテストと import のみ削除し、同ファイルの独立した worktree lifecycle identity テストは残す。
- 報告（未検証）: 検証提案: 非 Git の局所検証では activation と Gate、固定理由・署名 status、外部から投げられた同名・同 code の Error の一般化、部分取得後の cleanup、停止未確認時の保持、cleanup 失敗、Host の不正 schema と native boundary の安全な投影を確認する。テストの注入点を設けるなら固定された I/O 境界に限定する。型検査と差分検査も行う。実 Git を使う driver の準備・衝突・保持後 cleanup、Swift／署名済み実 macOS Probe は最終 combined pass で実行する。
- 報告（未検証）: 未解決の互換性: 現在 parseC6R7TaskBoundaryActivation の不正入力と無効な実行 Gate は code と name を持つ Error として同期 throw または Promise reject する。結果型に変更すると、例えば Gate 無効時は reject ではなく固定コードの結果を返すため、既存 consumer の契約が変わる。通常の Error を境界で throw すれば reject と固定 message は維持できるが、装飾なしでは error.code と独自 name は維持できない。提示された直接 consumer は integration test のみだが、既存挙動の厳密な互換範囲について判断が必要。

## Follow-up

- activation・Gate の失敗について、固定コード付きの結果への API 変更を許容するか、通常の Error による reject と固定 message を維持するかを決める。
