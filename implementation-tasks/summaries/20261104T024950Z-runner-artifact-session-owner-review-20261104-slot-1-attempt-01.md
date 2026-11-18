# runner-artifact-session-owner-review-20261104 実行Summary

- Task: runner-artifact-session-owner-review-20261104
- Worker: slot-1
- Attempt: ee5a04b6-f960-42c5-880e-23b7657ffa9e
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-04T02:49:50.461Z

## 実行結果

静的レビューで、Candidate経路が送信済み・送信不確定の状態を迂回できる問題と、Candidate IDのみの再検査がArtifact単位のロック外で走る問題を確認しました。前回のScanner証明の発行元照合と指定された分岐整理は改善されていますが、重複送信と直列化の受入条件は満たされていません。

## 変更Path

- なし

## 検証

- 指定範囲の要件、正式Ticket、先行Summary、Runner実装および対象Unit Testの静的確認: 実施。対象HEADは7ca261cbe1279c317f675046edb637a188f043ccで、未コミット差分を含む現在のソースを確認。契約に従いテスト、実ソケット、DB、ブラウザー、ネットワークは使用していません。

## Findings

- 報告（未検証）: [P1] Candidate経路が送信不確定状態を迂回します。src/artifacts/artifact-secret-send-retry.ts:195-206 は不確定なArtifactを拒否しますが、同ファイル:587-589と:737-749では完了証明がない場合にcompletedResultForを呼ばずsendPassedScanへ進みます。送信コールバック成功後にScanner応答が不正となり、同ファイル:442-457または:860-871でuncertainArtifactsに記録された後、同じScannerの正規CandidateをsendCandidateまたはrescanAndSendに渡すと、再び送信できます。正式Ticket AWOP-09-09-R3の同一Artifactの重複送信防止に反します。Artifactロック内で完了・不確定状態を必ず判定し、送信成功後の不正Scanner応答からCandidate両経路への再試行で送信回数が1回のままであることを検証する必要があります。
- 報告（未検証）: [P1] 別Scannerの証明を検出しても、通常送信へ移行します。src/artifacts/artifact-secret-send-retry.ts:587-589は発行元不一致を拒否せずsendParsedCandidateへ進み、:618-624から送信します。完全な転送wrapperが初回はScanner A、後にScanner Bへ転送する場合、Aで完了後にBが発行した同じArtifactの正規証明を渡すと、BのsendScannedが証明を受理し、:899-907で2回目の送信と完了更新が可能です。src/artifacts/artifact-secret-scanner.ts:910-912ではsendScannedのwrapper所有者を事前認証していません。完了済みIDについて証明不一致を送信可能な状態へ戻さず拒否してください。tests/unit/awop-09-09-secret-scanner-retry.test.ts:1898-1927の新規ケースは、wrapperが常にAへ転送するため、この切り替えを検出しません。
- 報告（未検証）: [P2] Candidate IDのみの再検査はArtifact単位で直列化されません。src/artifacts/artifact-secret-send-retry.ts:637-643はCandidate IDのロックを取得し、:681でrescanした後、:751-752で初めてArtifactのロックを取得します。同じArtifactに対するsendArtifactや、Artifact ID付きのrescanAndSendは別のロックを保持しているため、検査・再検査が並行します。これは正式Ticketのscan→rescan→sendを同一Artifactのserial ownershipで保護する条件に反します。保存済みCandidateからArtifact IDを解決してその所有権を取得する境界を検討し、Candidate IDのみの入力とArtifact直接入力の検査重複を観測する回帰ケースが必要です。
- 報告（未検証）: 確認した事実: src/artifacts/artifact-secret-scanner.ts:448-460は完了時と再試行時の両証明をWeakMapで検証し、発行Scannerを比較します。固定された完全wrapperでの正規再試行、別Scanner証明、偽造証明、保存済みCandidateと本文の不一致、異なるScopeの拒否はtests/unit/awop-09-09-secret-scanner-retry.test.ts:330-359、:1898-1927に記述されています。テストは実行していません。
- 報告（未検証）: 確認した事実: src/transport/transport-session.ts:750-773は無効化を伴う送信失敗でSessionを退役し、同じ送信コールバックの再利用を止めます。非無効化失敗の再試行分岐と関連Unit Testも確認しました。実接続での切断、受信側の冪等性、再起動後の状態は今回検証していません。
- 報告（未検証）: 保守性: src/artifacts/artifact-secret-send-retry.ts:637-642では所有権キーの入れ子三項演算子が解消され、:713-749ではCandidate状態と本文照合が段階的に分離されています。先行レビューが挙げた単一用途sendPassed wrapperも見当たりません。ScannerとRetryは大きいものの、今回確認した所有権・証明・送信の状態が密接に関連するため、分割だけを独立した欠陥とは判断しません。対象経路で不要になった旧wrapperは確認できませんでした。

## Follow-up

- Candidate経路の完了・不確定状態の判定とロック順を修正し、指摘した再送・競合ケースを対象テストで確認してください。
- 許可された検証環境で、実接続の切断とSession退役、および受信側の冪等性を確認してください。
