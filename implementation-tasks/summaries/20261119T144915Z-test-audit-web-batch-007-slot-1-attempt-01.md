# test-audit-web-batch-007 実行Summary

- Task: test-audit-web-batch-007
- Worker: slot-1
- Attempt: ce58a1af-8b59-4ad2-8c59-39a5bef05719
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-19T14:49:15.997Z

## 実行結果

読み取り専用の独立監査。tests/human-gates/render.integration.test.ts の静的な test 宣言は27件、登録される実行ケースも27件。主分類は A:23、U:4、B/C/D/E/F:0。ループはいずれもテスト本文内であり、追加ケースは登録しない。テストは実行していない。

## 変更Path

- なし

## 検証

- 静的読み取り: 対象テスト、package.json、tsconfig.test.json、tsconfig.test-render.json、.github/workflows/ci.yml、関連要件: 27宣言・27登録ケースを確認。テスト実行なし。CI経路は設定の静的解析のみ。

## Findings

- 報告（未検証）: 実行経路: package.json:16-17 の check は test を含み、tsconfig.test.json:10-14 が対象の .ts を dist-test 配下へ出力するが、node --test の tests/*.test.js は直下のみを対象とする。その後 .github/workflows/ci.yml:59-71 が同じ dist-test の2階層以上の *.test.js を収集・実行する。tsconfig.test-render.json:10 自体は .tsx のみを include するため、対象 .ts の存在は先行 check の出力に依存する。先行チェックが失敗すれば統合テストのステップには到達しない。静的経路であり、実際のCI成功・実行は未確認。Dに分類できる恒常的な不実行条件は確認できない。実行状態とテスト価値は別軸であり、重なり得る。
- 報告（未検証）: 境界: レンダーは注入したAPIと同期React hook shimを使用し、実際のブラウザのスケジューリング・DOMフォーカスやサーバ認可を検証しない（tests/human-gates/render.integration.test.ts:557-558）。Aは対象の表示・操作境界で重要な故障を捉えるとの判断であり、リポジトリ全体で完全な唯一性を証明した意味ではない。B/Eは同一入力・観測結果・故障を検知する代替を確認できず採用しない。
- 報告（未検証）: tests/human-gates/render.integration.test.ts:66 — A — 非承認者に現在の承認者・待機理由を残し、判断・承認ボタンを表示しない。UI可視性の検証であり認可の代替ではない。
- 報告（未検証）: tests/human-gates/render.integration.test.ts:77 — A — 現承認者に判断フォームと選択肢を表示し、初期送信をdisabledにする。
- 報告（未検証）: tests/human-gates/render.integration.test.ts:88 — A — RETURN時のコメント欄、保存済み不足情報・作業・証跡件数・解除条件を示し、追加入力やdetailsの初期展開を避ける。差し戻し要件の根拠は requirements/07-conflict-and-gates.md:303。
- 報告（未検証）: tests/human-gates/render.integration.test.ts:112 — A — サーバがAPPROVEだけを返す場合、REJECT/RETURN/ESCALATEをdisabledにし、コメント必須を視覚・ARIAで表示する。
- 報告（未検証）: tests/human-gates/render.integration.test.ts:127 — A — 判断対象、理由、解除条件、根拠、履歴、次の操作を表示し、内部ID・preを出さずform contextをheadingより前に置く。待機情報について requirements/07-conflict-and-gates.md:282。
- 報告（未検証）: tests/human-gates/render.integration.test.ts:166 — A — 仕様競合の既存・新規仕様、推奨、根拠、Requester、同一Project内Task/Map/Requestリンクと内部enum非表示を確認する。判断材料は requirements/07-conflict-and-gates.md:156-166。
- 報告（未検証）: tests/human-gates/render.integration.test.ts:239 — A — 投影データ不足時に未割当を示し、推奨・影響・根拠・管理者や存在しないMap/Requestリンクを推測しない。
- 報告（未検証）: tests/human-gates/render.integration.test.ts:265 — A — 明示された管理者へのエスカレーションと未割当・優先順位理由を表示し、判断フォームを出さない。
- 報告（未検証）: tests/human-gates/render.integration.test.ts:289 — A — 任意文字列の判断対象に含まれるHTML特殊文字をエスケープし、script要素を生成しない。
- 報告（未検証）: tests/human-gates/render.integration.test.ts:302 — U — 判断対象→根拠→操作→選択の順序を検証。重要な操作順の要件または同じ順序を保証する代替の有無は未確定。
- 報告（未検証）: tests/human-gates/render.integration.test.ts:328 — U — 承認見出しと旧breadcrumb/back linkの不在を検証。重要な公開契約か単なる表示方針かを確認できない。
- 報告（未検証）: tests/human-gates/render.integration.test.ts:338 — U — 自分の担当Gateが他者のGateより先にあることとラベルを検証。ただしindexOf比較は片方が未出現の -1 でも通り得る。厳密な優先順位契約と代替の有無は未確定で、テスト全体が無意味とは断定しない。
- 報告（未検証）: tests/human-gates/render.integration.test.ts:356 — A — 現承認者でも終端状態の説明を表示し非承認者理由や旧操作見出しを出さない。1登録内で APPROVED、REJECTED、CANCELED、EXPIRED の4値を走査。操作コントロール全体が確実にないことまではこれらのアサーション単独では証明しない。
- 報告（未検証）: tests/human-gates/render.integration.test.ts:369 — A — 初回取得失敗でエラーと再試行を示し、gate-1を表示しない。実際の再試行クリックはこのケースでは検証しない。
- 報告（未検証）: tests/human-gates/render.integration.test.ts:383 — U — 証跡の説明は示し、生ID・版を隠す。表示上の重要性と同一境界の代替の有無は未確定。テスト名のC4 return contract自体は操作リクエストで検証していない。
- 報告（未検証）: tests/human-gates/render.integration.test.ts:398 — A — 未割当の説明と非操作理由を表示し、担当変更先を出さない。未割当時の判断禁止は requirements/07-conflict-and-gates.md:301。
- 報告（未検証）: tests/human-gates/render.integration.test.ts:412 — A — 判断内容、担当者名、Task名とスコープ付きリンクを表示し、主表示のIDやversionを抑制する。
- 報告（未検証）: tests/human-gates/render.integration.test.ts:433 — A — 表示名が欠落するとTask名・担当者名の取得失敗を示し、IDを名前として扱わない。
- 報告（未検証）: tests/human-gates/render.integration.test.ts:441 — A — ネストされた判断材料・証跡・履歴を保持しつつ内部ID、enum、技術的keyを隠す。表示確認は6文字列を同一テスト内で走査する。
- 報告（未検証）: tests/human-gates/render.integration.test.ts:455 — A — inbox/detailの両バッジと再提出時の自分待ち非表示を検証。1登録内の6入力は OPEN通常→判断待ち、OPEN returnRequirements={}→再提出、OPEN未割当→未割り当て、OPEN未割当+returnRequirements={}→未割り当て、APPROVED未割当→承認済み、REJECTED+returnRequirements={}→却下済み。
- 報告（未検証）: tests/human-gates/render.integration.test.ts:559 — A — 新しいread後に古いoperationが完了しても新Gate・actor・display・draftを保持し、古いconflictでは再取得せず、次のRETURN送信にversion 9とtrim済みコメントを使う。同一登録内の outcome は success/conflict/failure。
- 報告（未検証）: tests/human-gates/render.integration.test.ts:598 — A — Gate選択変更で旧draftを消し、捕捉済み旧入力・submitを拒否し、再読込後に選択されたgate-2へRETURN/version 2/trim済みコメントを送る。
- 報告（未検証）: tests/human-gates/render.integration.test.ts:623 — A — 同一scopeのread失敗時は直近の表示・draftを保持し、Project切替時は旧表示と旧operation結果を隠し新Projectを表示する。
- 報告（未検証）: tests/human-gates/render.integration.test.ts:647 — A — conflict後に旧inboxを隠し、refresh失敗からretryし、選択Gateを保持しつつdraftを消し、更新version 7で再送する。
- 報告（未検証）: tests/human-gates/render.integration.test.ts:675 — A — 同じ捕捉済みsubmitを即時二重呼び出ししてもAPI呼出しが1回であり、ESCALATEにnullable targetApproverIdとexpectedVersionを含め、成功を表示する。サーバ側の永続的idempotencyは検証しない。
- 報告（未検証）: tests/human-gates/render.integration.test.ts:692 — A — replacement read失敗とoperation成功/失敗の組合せで直近エラーの優先順位と同一scopeの表示保持を確認。1登録内で outcome=[success,failure] × readFirst=[true,false] の4順序を走査。
- 報告（未検証）: tests/human-gates/render.integration.test.ts:731 — A — 初期pendingと成功emptyを区別し、その後read失敗でも空結果を保持してエラーを併記する。
- 報告（未検証）: 基準コミット 5583733c9cd364f7ea29028c2b09e6de6e3f7992 は依頼側からの提示値。現在のHEADや差分を検証するgit実行手段は使用しておらず、基準以降の変更の有無は未確認。

## Follow-up

- Uの4件について、対象UIの正式な受入条件と、同じ入力・観測結果・故障を検知する代替テストを確認する。
- CIの実際の実行履歴と現在のHEAD／差分は、この静的監査とは別に確認する。
