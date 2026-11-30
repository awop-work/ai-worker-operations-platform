# changeset-outcomes-design-review-20261106 実行Summary

- Task: changeset-outcomes-design-review-20261106
- Worker: slot-1
- Attempt: e12e3931-9942-4ff4-90b2-5ef230e6966f
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-05T17:42:34.022Z

## 実行結果

読み取り専用で指定範囲の呼び出し先、保存済み Draft の二つの外側の呼び出し先、Serializable トランザクション所有者、関連テストを確認した。期待される入力失敗は outcome に移せるが、既存の公開失敗分類と、書き込み後に例外でロールバックする境界を維持する必要がある。指定範囲外の再エクスポート利用者は確認できないため、全リポジトリにおける直接呼び出し先の完全性は未確認。

## 変更Path

- なし

## 検証

- 指定されたソース、要件、Ticket、テストに対する read-only rg / nl / cat: 確認済み。テスト、アプリケーション、DB、ネットワークは実行していない。

## Findings

- 報告（未検証）: 根拠: requirements/08-maps.md:78-80, 132-146, 219 と implementation-tasks/08-maps/tickets/AWOP-08-03-C1-analyzer-privacy-server-validation.md:24-41 は、相対 Path、Repository 単位の初期解析、Draft 保存、Project／Repository／Map Version の検証と機密情報除外を要求する。outcome 化でこれらの判定や順序を変えない。
- 報告（未検証）: 観測: src/control-server/analysis/change-set-draft-payload-input.ts:555 の成功値は凍結された MapChangeSetDraft。直接呼び出しは同ディレクトリの change-set-draft-ingress-input.ts:120、runner/initial-analysis-runner-draft-ingress.ts:203、persistence/map-change-set-impact-scope.ts:80、および tests/unit/awop-08-03-analyzer-server-validation.test.ts:94,100,117,137。ingress.ts は再エクスポートする。入力失敗は INPUT_INVALID または ALLOWLIST_VIOLATION で、field は多くが draft だが、必須フィールド欠落・未知キー・不正 opaque text は field なし、不正 Project ID は projectContext、不正 Task ID は draft。Path は ALLOWLIST_VIOLATION/draft。これらの例外形状を一律の draft に正規化しない。
- 報告（未検証）: 観測: payload parser の初期 Impact Proposal と Code Graph の外部 protocol parser は src/control-server/analysis/change-set-draft-payload-input.ts:650-652 で直接呼ばれ、例外を ingress error に変換しない。一般の ingest はその予期しない例外をそのまま拒否し、initial ingress は同じ例外を含め INPUT_INVALID にし、保存済み Draft の外側の二つはそれぞれ独自分類に変換する。outcome 化では、この差を維持する。
- 報告（未検証）: 観測: src/control-server/analysis/change-set-draft-message-input.ts:103 の直接呼び出しは change-set-draft-ingress-input.ts:83。成功値は凍結された ParsedDraftMessage。明示的な不正 message／envelope は MESSAGE_INVALID/message、不正 scope または scope 内の不一致は MESSAGE_INVALID/scope。ただし共有 requiredField／assertKnownFields は MESSAGE_INVALID・field なし、共有 ID／opaque parser は INPUT_INVALID/projectContext、INPUT_INVALID/draft、または field なしを返す。validateEnvelope／parseResultId の例外は MESSAGE_INVALID/message に捕捉され、その他の未捕捉例外は呼び出し元まで伝播する。
- 報告（未検証）: 観測: normalizeChangeSetDraftIngressInput の直接呼び出しは src/control-server/analysis/change-set-draft-ingress.ts:291,296。成功値は projectContext、principal、draft、mapChangeSetId、任意 message を持つ凍結済み値。parseChangeSetDraftIngressInput と validateChangeSetDraftIngressInput は同一関数の別名。形状・排他的な draft/payload/message の失敗は INPUT_INVALID/draft、ProjectContext の検証例外は PROJECT_SCOPE_DENIED/projectContext、Draft の Project 不一致は同コード/draft、message と Draft の Project／Repository 不一致は同コード/scope、Task／Map Version 不一致は INPUT_INVALID/message。共有ヘルパーや子 parser の code／field はそのまま伝播し、未捕捉の予期しない例外には一般的な fallback がない。
- 報告（未検証）: 観測: 評価順は ingress の既知フィールド→ProjectContext→principal→入力三択→message 検証→mapChangeSetId の生成／検証→payload 検証→Project scope→message scope、Task、Map Version の順。以後 src/control-server/analysis/change-set-draft-ingress.ts:173-286 は message digest→Task／Map Version 必須→認可→current Map Version→Supervisor context／result／canonical node 検査→保存の順。Supervisor 入口は外側の形状を先に検査し、正規化後に Task／Map Version 必須を SUPERVISOR_IMPACT_INVALID/supervisorImpact とする。分割や早期 return で先行するエラーを変えない。
- 報告（未検証）: 観測: initial-analysis-runner-draft-ingress.ts:187-206 は識別子、generation、base 情報の後に payload を解析し、解析内の期待失敗と予期しない例外をすべて INPUT_INVALID にする。その後の同一性検査、Draft scope 検査、binding 読み込み、proposal trace／semantic 検査、既存 Draft 読み込みの順を維持する。同ファイル:268 の semantic parser はこの catch の外にあるため、例外を INPUT_INVALID に吸収しない。
- 報告（未検証）: 観測: persistence/map-change-set-impact-scope.ts:71-80 は保存済み proposal から server metadata を除外し、非 record／必須キー欠落では built-in Error、それ以外は payload parser の結果または例外を返す。外側の map-change-approval-reader.ts:673-697 は解析失敗をすべて MAP_APPROVAL_READ_ERROR の built-in Error にし、続く Project、Repository、Task、Version、種別、状態、mode、commit の不一致も同じ Error にする。map-change-set-apply-repository.ts:455-499 は解析失敗とこれらの scope／状態不一致を MAP_CHANGE_SET_APPLY_STATE_CONFLICT_CODE に変換する。予期しない例外もそれぞれ同じ既存 fallback に含まれる。
- 報告（未検証）: 観測: map-change-set-apply-repository.ts:1380 の保存済み Draft 解析は、その関数内では Map Version 更新などの書き込みより前にあるが、同ファイル:1629 以降には呼び出し元所有の transaction 用入口があり、先行書き込みがないとは限らない。失敗 outcome を transaction callback から正常 return すると先行書き込みが commit され得る。既存の STATE_CONFLICT 分類を保つため、境界では現在の code を伴う built-in Error を throw し、Serializable 所有者の :1613-1622 の外側で既存どおり分類する。
- 報告（未検証）: 観測: task-impact-workflow-prisma.ts:539-567 では Draft 作成後、全 Planned Impact を覆わない場合や後続 node 不一致で失敗し得る。さらに Evidence 作成と各 Impact 更新がループ内で行われるため、後続要素の失敗は先行書き込みを残し得る。これらは built-in Error を throw し続ける必要がある。change-set-draft-ingress.ts:50-80 の INVALID は Draft 作成前に返るが、呼び出し側 :540 は Error に変換しており、上位 transaction の先行書き込みも保護する。
- 報告（未検証）: 観測: workflow/task-workflow-production-continuation.ts:596-623 は Serializable transaction を所有し、continueTaskWorkflowInTransaction の !ok を built-in Error に変換して rollback、外側で捕捉して Result を pending に保つ。:410,419,452,502 の failure outcome を transaction callback から直接 return しない。apply repository の変更後の失敗、Impact Draft 保存後の coverage／node 不一致、複数 Impact の途中失敗、continuation の !ok は、いずれも transaction を成功終了させない。
- 報告（未検証）: 提案: 最小の一貫した移行単位は、(1) payload・message の共有検証ヘルパーと ingress 正規化を、code／任意 field を保持する outcome として同時に移す、(2) 通常／Supervisor ingress の公開境界で現行の拒否形状を復元し、initial ingress では失敗を INPUT_INVALID に写す、(3) 保存済み Draft の投影と二つの外側の分類を同時に更新する、の三つ。予期しない例外は既存 catch の位置ごとに扱い、不要な custom Error と forwarding を除去しても公開分類と transaction 境界の throw は保持する。
- 報告（未検証）: 既存テスト: tests/unit/awop-08-03-analyzer-server-validation.test.ts:19,93-147 は error family、allowlist、絶対 Path、message、base commit を対象とする。tests/unit/awop-08-03-change-set-draft.test.ts:77-211 は Draft 生成と安全な Path を対象とする。tests/integration/awop-08-05-supervisor-impact-draft.test.ts:115-304 は保存と stale／scope 拒否を扱うが in-memory repository を使うため実 DB の rollback 証拠ではない。
- 報告（未検証）: 実 DB 関連の既存テスト: tests/integration/awop-08-09-c0-map-change-approval-version.test.ts:53,221-380 は保存済み approval と transaction 内の rollback probe、tests/integration/awop-08-09-c1-map-domain-e2e.test.ts:270,1208-1280 は Map lifecycle と application proof の rollback probe、tests/integration/awop-04-13-continuity-validation.test.ts:746-892 は workflow の成功／検証失敗と Impact acceptance を扱う。既存 probe が今回の Draft 作成直後または複数 Impact の途中失敗を直接検証するとは確認できないため、その具体的な失敗注入と書き込み不在の実 DB 検証を移行時に追加することを推奨する。

## Follow-up

- 全リポジトリにおける再エクスポート利用者までの完全な直接呼び出し一覧が必要な場合は、指定 read scope を対象リポジトリ全体へ拡張する。
