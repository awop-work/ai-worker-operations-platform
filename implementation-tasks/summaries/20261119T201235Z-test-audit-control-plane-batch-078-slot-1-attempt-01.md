# test-audit-control-plane-batch-078 実行Summary

- Task: test-audit-control-plane-batch-078
- Worker: slot-1
- Attempt: 50d949b2-536d-465e-95a6-0b94792c6ec3
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T20:12:35.701Z

## 実行結果

静的調査: 対象はトップレベル16宣言、うち3つが動的サブテスト宣言を含む。実行時登録は親16件＋子16件＝32ノード。分類はノード単位でA 11、U 21、B/C/D/E/F 0。親は子を集約するため、32を独立した振る舞いの数と解釈しない。テスト未実行。

## 変更Path

- なし

## 検証

- 静的調査のみ: 対象ファイル全文、CI設定、コンパイル対象、テスト発見・除外ロジック、正式Ticketと要求を確認。契約に従いテストやコマンドは実行していない。

## Findings

- 報告（未検証）: 根拠: spec/implementation-tasks/04-workflow/tickets/AWOP-04-03-R7-pr18-reserved-reconciliation.md:34-53 は再起動照合、一致確認、安全停止、重複防止、並行収束を要求。spec/requirements/10-deployment-and-quality.md:116-119 は復旧照合中の外部書込み停止を要求。以下のパスは control-plane 相対で、全ケースは tests/unit/awop-04-03-r7-reserved-reconciliation.test.ts 内。
- 報告（未検証）: CI: tsconfig.control-plane-tests.json:69 が対象をコンパイルし、package.json:43-45,51-53 と scripts/quality/run-compiled-tests.ts:44-55,71-85,98-122 を経由して .github/workflows/ci.yml:18-39 の通常checkで発見される。除外対象は integration パスのみ（scripts/quality/database-gate-test-paths.ts:11-13,126-153）で、このunitは除外されない。前提ステップが成功した場合の静的な実行経路であり、実際のCI実行を確認したものではない。実行有無と価値分類は独立し重複し得る。Dを示す未到達条件は見つかっていない。
- 報告（未検証）: :193 A — RESERVED復旧成功、fenceの開閉、同一インスタンス並行・再実行、既存Task一件とCOMMITTEDを同時に検査。fakeClientのtransactionは実DBの原子性を証明しない（:107-109）。
- 報告（未検証）: :223 A — 独立した2照合器が同一RESERVED行へ並行して収束することを検査。fake CASであり実DB競合の証明ではない。
- 報告（未検証）: :237 A — 1登録内の逐次6反復で、missing task、no Task ID or handoff evidence、Task ID without corroboration、Task existence without handoff corroboration、foreign project、reader failureを検査。各々BLOCKED、fenced、pending／unresolved、IN_DOUBT、期待理由、Task未作成を確認。6件は別テスト登録ではない。
- 報告（未検証）: :301 U — 親テスト。4サブテストを逐次登録する集約ノードであり、独立した挙動を直接検査しない。
- 報告（未検証）: :309 U — RESERVED: 無効理由 undefined、null、空文字、先頭空白、改行入り、257文字、数値7を全て拒否して無書込み、有効理由ではIN_DOUBTへの一回の条件付き変更と行内容を確認。公開境界での必須性や別カバレッジは未確定。
- 報告（未検証）: :309 U — IN_DOUBT: 上記7種類の無効理由を拒否し、有効理由でも既存状態を維持し書込みゼロ。状態固有の必要性は未確定。
- 報告（未検証）: :309 U — COMMITTED: 上記7種類の無効理由を拒否し、有効理由でもCOMMITTEDを返し行を変更しない。private mapperの契約上の重要性は未確定。
- 報告（未検証）: :309 U — RELEASED: 上記7種類の無効理由を拒否し、有効理由でもRELEASEDを返し行を変更しない。private mapperの契約上の重要性は未確定。
- 報告（未検証）: :360 U — 未知statusを2種類の理由で拒否し、理由getterを読まずtransaction／更新しない。安全な拒否と内部評価順の両方を検査しており、分類を断定しない。
- 報告（未検証）: :386 U — 親テスト。3サブテストの集約で、個別の必要性は未確定。
- 報告（未検証）: :393 U — RESERVED with Task: 有効理由でIN_DOUBT化しTask IDを消去、CAS引数と行、生成なしを検査。この入力状態の正当性や必要性は未確定。
- 報告（未検証）: :393 U — IN_DOUBT with Task: 既存行を変えずIN_DOUBTを返す。Task証拠のある状態の契約上の必要性は未確定。
- 報告（未検証）: :393 U — RELEASED with Task: 既存行を変えずRELEASEDを返す。このデータ形状の互換性や到達可能性は未確認。
- 報告（未検証）: :429 U — 親テスト。9種類の不整合ライフサイクル行を子テストとして集約する。
- 報告（未検証）: :442 U — COMMITTED without Task: 不正行を拒否、理由を読まず更新なし。永続DBでの到達可能性は未確認。
- 報告（未検証）: :442 U — COMMITTED without commit time: 同じ安全拒否と無更新。到達可能性は未確認。
- 報告（未検証）: :442 U — COMMITTED with release time: 同じ安全拒否と無更新。到達可能性は未確認。
- 報告（未検証）: :442 U — RELEASED without release time: 同じ安全拒否と無更新。到達可能性は未確認。
- 報告（未検証）: :442 U — RELEASED with commit time: 同じ安全拒否と無更新。到達可能性は未確認。
- 報告（未検証）: :442 U — RESERVED with commit time: 同じ安全拒否と無更新。到達可能性は未確認。
- 報告（未検証）: :442 U — RESERVED with release time: 同じ安全拒否と無更新。到達可能性は未確認。
- 報告（未検証）: :442 U — IN_DOUBT with commit time: 同じ安全拒否と無更新。到達可能性は未確認。
- 報告（未検証）: :442 U — IN_DOUBT with release time: 同じ安全拒否と無更新。到達可能性は未確認。
- 報告（未検証）: :470 A — 親Execution identity不一致ではCOMMITTEDにせずIN_DOUBT、外部書込み禁止、reasonとTask件数を検査。
- 報告（未検証）: :494 A — IN_DOUBTを再列挙し証拠不足なら閉鎖、その後の再起動でServer証拠によりCOMMITTEDとしてfenceを開く復旧経路。
- 報告（未検証）: :535 A — IN_DOUBTに対する独立照合器の並行収束を検査。fake transactionのため実DB競合保証ではない。
- 報告（未検証）: :549 A — Server所有のrelease確認証拠でTaskなしのIN_DOUBTをRELEASEDに収束しfence解除。
- 報告（未検証）: :578 A — Controller統合で未解決IN_DOUBTの外部書込みfenceが閉じたままであることを検査。
- 報告（未検証）: :603 A — Controller統合でRESERVEDをfenceに含め、COMMITTED後のみ外部書込みを許可することを検査。
- 報告（未検証）: :627 A — production proposal compositionのfence拒否コードと、snapshot読込み・Gate・handoff未実行を検査。
- 報告（未検証）: :677 A — 起動時repository障害の安全なエラーとFAILED fence、mutation transaction障害時のエラーと行保持を検査。実際のDB rollbackを証明するものではない。
- 報告（未検証）: :703 U — 独立closureのfence分離、start Promise再利用、injected repository receiver、未設定時のfail-closedを混合。安全性と関数参照・呼出し細部が混在し、他テストとの完全な一致は未確認。
- 報告（未検証）: B/Eに必要な同一入力境界・結果・故障を検出する具体的な代替テストは確認できていないため、推測で重複認定していない。統合テスト tests/integration/awop-04-03-r7-reserved-reconciliation.test.ts は存在するが、fake unitと実DBの保証は同一ではない。Fも互換性・動的参照・永続データの検討不足により認定しない。
- 報告（未検証）: 提示された開始時git statusは baseline 926772f と整合するが、現在のHEADを独立検証する実行手段は使用していない。後続変更の証拠は観察していない。

## Follow-up

- Uの解消には、永続スキーマ・既存データ互換性と動的呼出しを調べ、各不正行およびprivate APIの到達可能性・別テストの境界を照合する。
