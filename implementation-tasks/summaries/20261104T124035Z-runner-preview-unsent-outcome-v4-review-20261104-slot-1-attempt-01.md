# runner-preview-unsent-outcome-v4-review-20261104 実行Summary

- Task: runner-preview-unsent-outcome-v4-review-20261104
- Worker: slot-1
- Attempt: 230811e7-4abd-4163-a392-59655c9d06e7
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-04T12:40:35.006Z

## 実行結果

レビュー対象の配送境界に、敵対的な callback 入力によって同一 Preview を二重送信できる経路があります。指定範囲の差分は広く、全実行経路と既存テストの完全な照合は未完了です。

## 変更Path

- なし

## 検証

- git diff HEAD、git show HEAD、および指定範囲のソース・テストの読み取り: 実施。対象範囲には広範な既存差分があり、全差分の網羅的なレビューは未完了。
- テスト・ネットワーク・Native 検証: タスク制約に従い未実施。引継ぎ Summary のテスト成功は今回の独立した実行結果ではない。

## Findings

- 報告（未検証）: [P1] src/artifacts/artifact-preview-share.ts:982-1002 — callback の状態を確認してから delivery を pending にするまで、入力のプロパティ読み取りと spread が実行されます。敵対的 scanner は例えば scanStatus getter 内で同じ sender を正しい入力で再入呼び出しできます。内側の呼び出しが pending にして transport を開始した後、外側は状態を再確認せず pending にしてもう一度 transport を呼ぶため、同一 Preview の二重配送が可能です。入力検証中も再入を拒否する状態を確保し、検証失敗時の安全な復帰を明示する必要があります。これは静的な実行経路の分析であり、テストは実行していません。
- 報告（未検証）: [P2] src/artifacts/artifact-preview-share.ts:139-143,981-1020 — 公開 invokeArtifactPreviewSender は発行済み sender を受け取る任意コードから trusted 経路を実行できます。構造的 scanAndSend adapter は sender と scanInput を受け取るため、この関数または通常 sender を scan 前に呼び、PASSED と一致する本文・metadata を自己申告すれば transport に到達できます。敵対的 scanner を防げないという前提は HEAD にも存在しますが、公開 capability 自体は scanner の実行証明ではありません。requirements/09-interface-and-artifacts.md の送信直前の Secret scan 保証は、構造的 adapter を信頼するという明示的な境界に依存します。
- 報告（未検証）: [P2] src/artifacts/artifact-preview-share.ts:981-982,1000 — 要求された複雑な判断の簡素化は未完了です。active、delivery、trusted の否定を入れ子にした guard と、後段の not-sent 早期 return を合わせて初めて再試行条件が分かります。特に同 guard は入力検証中の再入を保護していません。状態遷移を明示した早期 return に整理する際、先の二重送信も防ぐ必要があります。
- 報告（未検証）: src/artifacts/artifact-preview-share.ts:784-808 — transport の send/share の getter 評価順と send の二度読みは HEAD と同じです。Proxy、accessor、非 plain object の sender 不在は配送不明として扱い、plain data property の undefined だけを未送信と判定します。transport 呼び出し後の例外は配送不明です。ただし、前述の入力検証時の再入により全体の一回送信は成立しません。
- 報告（未検証）: src/artifacts/artifact-preview-share.ts:1003-1024 および src/artifacts/artifact-secret-composition.ts:384-396 — 直接 Composition と sender 参照をそのまま転送する wrapper は、確実な sender 不在から復旧できます。sender を別関数に置き換える wrapper は capability を失い、未送信でも配送不明として再確認を抑止します。HEAD の再試行可能な挙動からの変更であり、安全側ですが正当な変換 wrapper の復旧を拒否します。
- 報告（未検証）: src/artifacts/artifact-preview-share.ts:984-998 と src/artifacts/artifact-secret-composition.ts:276-286,329-365 — 本文 digest、サイズ、確認状態、直列化 metadata を照合し、実際の transport には保存済み Preview から作った入力を渡します。Composition は scanner 発行 sendable の本文と metadata を照合し、retry 側は送信前に認可と proof を再確認します。検出・失敗時の隔離全経路は今回網羅的に検証できていません。
- 報告（未検証）: src/artifacts/artifact-preview-share.ts:1040-1049 — pending、unknown、sent の失敗は再送を抑止し、確認終了時に callback を失効します。偽の通常 sender の返値は配送分類でなく response として扱われ、例外は unknown になります。対象箇所に Error identity や sentinel による分岐は見当たりません。
- 報告（未検証）: src/artifacts/artifact-secret-composition.ts:15-23 は Preview を import しますが、指定範囲内の検索では Preview から Composition への import はなく、この2モジュール間の循環依存は確認されませんでした。invokeArtifactPreviewSender は既存実装ファイル内で WeakMap を所有・呼び出す関数であり、export-only re-export ファイルではありません。src/artifacts の HEAD 比較でも追加ファイルはありません。
- 報告（未検証）: src/runtime/remote-cancel-production-host.ts:834-845 は本番 Composition を生成し、src/transport/transport-session.ts:747-766 は sendArtifactWithOutcome を使用します。指定されたソース範囲では Preview constructor の本番呼び出しは見つかっていません。tests/unit/awop-09-09-secret-scanner-composition.test.ts:317-470 は直接・透明・変換 wrapper、偽結果、遅延 callback、getter を fake transport で検査していますが、上記の入力 getter による再入は確認できていません。

## Follow-up

- 入力検証中の再入を含む二重送信防止を修正し、敵対的 getter と Proxy を使った回帰検証を行う。
- 構造的 scanner を信頼済み adapter とする前提と、変換 wrapper の復旧制限を受け入れるか確認する。
- 残る広範な差分、隔離と認可の全経路、および必要な実ネットワーク・Native 検証を別途確認する。
