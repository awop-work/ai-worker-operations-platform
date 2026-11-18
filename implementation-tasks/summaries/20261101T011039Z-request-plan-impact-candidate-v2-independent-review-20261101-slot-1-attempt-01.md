# request-plan-impact-candidate-v2-independent-review-20261101 実行Summary

- Task: request-plan-impact-candidate-v2-independent-review-20261101
- Worker: slot-1
- Attempt: 5ee6b41e-e1fa-44c1-83a0-de395679a23c
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-01T01:10:39.478Z

## 実行結果

候補はImpactの全件再走査を索引化し、safeSummaryに依存せず後段の証拠検証を維持している。一方、Task・依存関係の反復走査が残り、計算量に関する受入条件を満たさない。追加テストにも証拠とMapの変更を検証し切れない箇所がある。

## 変更Path

- なし

## 検証

- shasum -a 256: 現行storage、候補、候補テスト: 3ファイルとも指定SHA-256と一致。
- 現行ファイルと候補の差分、admission、Impact永続化、関連要件・テストの静的確認: 実施。指定に従いテスト、DB、ネットワークは使用していない。

## Findings

- 報告（未検証）: [P2] Taskと依存関係の反復走査が残る。候補のrequest-plan-impact-candidate.ts:851-855では各入力Taskと各保存Taskの組合せでrows.findを実行し、:920-930では候補ごとにrows.filterを実行する。最終検証の:966-977でも全行をTaskごとに走査する。Task数をT、結合行数をRとすると初期候補構築だけで最悪O(T²R)となり、Impact索引があってもProjectロック保持中の計算が増える。これは現行から引き継いだ処理だが、指定されたTaskとImpact両方の索引化という受入条件は未達。保存Taskの代表行と依存行をTask ID別に一度索引化し、候補・最終検証で再利用するのが最小の対応。実DBでのロック時間や改善率は未計測。
- 報告（未検証）: [P2] 候補テストrequest-plan-impact-positive-candidate.test.ts:604-615のevidenceとmapVersionIdの変更は存在しないランダムIDを使うため、現在性・承認範囲の拒否だけでも成功し、正当な別の証拠やMapを使った場合に既存のcontentDigest検証が変更を拒否することを証明しない。:622-626も件数とbeforeStateしか確認しない。承認範囲内で有効な別証拠への変更、実在する別の有効Mapへの変更またはMapのcurrentness変更をそれぞれ用意し、拒否と保存済みImpact・証拠・Queue・receiptの不変性を確認する必要がある。順序付き複数Impactの入替えと、Impactで区別されるTaskに依存関係があるケースも、この変更の回帰を検出する追加対象となる。
- 報告（未検証）: 観察: 候補:873-905、:933-950はImpactをTask IDとImpact IDで索引化し、比較結果を入力位置と保存Task IDの組合せでキャッシュする。保存IDはprojectId・Task ID・Impact順序から導出されるため、順序変更は照合対象を変える。明示Task IDは先に予約され、prepared Task IDの重複も拒否される。確認した範囲では新たなID衝突による誤受理は見つからなかった。
- 報告（未検証）: 観察: 候補はsafeSummaryを照合に使わない。task-plan-workflow-impact.ts:40-86の既存admissionはMapと証拠の現在性、関連proof、入力draftを含むcontentDigestを再検証するため、候補の粗い照合を通過しても変更された証拠やproofはそのまま受理されない。同一Task属性とImpactで証拠だけが異なる複数Taskは候補側で区別できず、曖昧な再送として拒否され得る。安全側の制限であり、証拠だけを使う識別は今回の候補では未対応。
- 報告（未検証）: 観察: persistPlanは既存のProjectロック後に照合し、後段のadmissionと同じトランザクションで処理する。候補が追加するImpact読取はロックを取得しない。静的確認の範囲で新しい認可回避、proof省略、ロック順序変更、部分コミットは見つからなかった。

## Follow-up

- Task・依存関係の索引化と、実在する別証拠・Map、複数Impact順序、依存関係を含む回帰ケースを整えたうえで、指定の実DB統合テストと型検査を実行する。
