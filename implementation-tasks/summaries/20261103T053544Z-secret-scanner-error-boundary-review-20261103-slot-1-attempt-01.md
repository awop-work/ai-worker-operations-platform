# secret-scanner-error-boundary-review-20261103 実行Summary

- Task: secret-scanner-error-boundary-review-20261103
- Worker: slot-1
- Attempt: c3507fe8-5a49-4cff-9fde-dac205e68822
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-03T05:35:44.051Z

## 実行結果

Scannerの人工的なErrorは、入力検証を安全な組み込みErrorに、送信・Queueの分岐を明示的な結果に置き換えられる。ただし、Queue実装と一部の実送信テストは指定されたread scope外のため、実行枠の詳細と実送信経路の検証網は確定できなかった。

## 変更Path

- なし

## 検証

- 読み取り専用のソース・要件検索: 実施。テスト、実装、ネットワーク接続は実行していない。

## Findings

- 報告（未検証）: 要件: requirements/09-interface-and-artifacts.md:222 は送信直前に本文・Metadata・添付を検査し、:224 は検出または検査不能時の隔離と送信禁止、修正後の再送を要求する。:226-228 は必須Artifactの完了待ちとQueue満杯時の待機を要求する。
- 報告（未検証）: 観測: src/artifacts/artifact-secret-scanner.ts:41-46 のfactoryとguardはtagged Errorのcode・field・identityを作る。failは入力、設定、Queue、送信失敗に使われる。serializeMetadataは同じguardで入力エラーを再送出するが、同一の安全な組み込みErrorへ統一すればidentity分岐は不要になる。外部consumerがfieldを判定する箇所は指定範囲内では見つからなかった。
- 報告（未検証）: 観測: scanner.ts:779-955 では入力準備後に専用Queueへ投入する。検出、detector例外・不正結果、Queue例外は非送信の隔離結果へ変換し、隔離失敗はQUARANTINE_FAILEDかつquarantined=falseで返す。scanAndSendは送信失敗だけをError identityとSEND_FAILED codeでQueue失敗から区別する。sendScannedは全scanner Errorを再送出し、それ以外をQUEUE_FAILEDに変換する。
- 報告（未検証）: 提案: private$sendInsideQueueは送信成功または送信失敗の明示的なdiscriminated resultを返し、scanAndSendとsendScannedがQueueの外側で区別する。Queue投入そのものの例外や不正な戻り値は送信成功とみなさず、既存の隔離・非送信経路を保つ。送信失敗をQueue失敗として隔離・再スキャンしない。送信時例外の内容は結果やログに載せない。
- 報告（未検証）: 提案: prepareArtifact、parsePassedScan、設定検証などの不正入力は固定文言の組み込みErrorで拒否し、scannerのcode、field、factory、guardを除去する。src/artifacts/artifact-secret-send-retry-support.ts:666のisScannerInputErrorと、src/artifacts/artifact-secret-send-retry.ts:213,543の分岐を同時に変更する必要がある。入力不正を一般的な一時障害として再試行しないよう、呼び出し前の明示的な検証結果、またはscanner APIの明示的な入力不正結果で分類する。Errorのmessageやidentityによる分類は使わない。
- 報告（未検証）: 観測: retry.ts:178-298は検出を即時停止し、検査失敗を上限まで再試行する。統合scanAndSendでは送信コールバック内で送信を上限まで再試行し、lastSendableを使って送信失敗を分類する。sendPassedScanは証明済みscanを専用Queueで送信し、成功結果を記憶する。rescanAndSendは修正候補を再検査し、PASSED以外を送らない。同一Artifactの所有権と完了結果の重複排除も維持する必要がある。
- 報告（未検証）: 観測: scanner.tsのsendable proofはscanner、Artifact ID、本文、Metadataに結び付く送信認可の仕組みであり、Error identityとは別物である。変更時も偽造・変更・別scannerの証明を拒否する。redaction.ts:652-666は隔離元ではなく新しい候補を再検査する。
- 報告（未検証）: 観測: composition.ts:341-400はPreviewの内容・Metadataとsendableを照合してから送信する。:447-457のscanner Error guardはretry生成時の例外を安全な設定エラーへ変換するためのもので、scanner factory除去時に見直す。preview-share.tsの確認経路も失敗を非送信に保つ必要がある。
- 報告（未検証）: 観測: runtime/remote-cancel-production-host.ts:812-836は実行枠Queue、実scanner、compositionを生成してtransportに渡す。transport/transport-session.ts:764-819は認可とdigest検証後にcompositionを呼び、成功以外を拒否し、channel送信失敗を別のtransport失敗として扱う。production構成には明示的なredaction指定がなく、修正・再送の実運用配線はこの範囲だけでは確認できない。
- 報告（未検証）: 既存の対象テスト: tests/unit/awop-09-09-secret-scan-quarantine.test.ts、awop-09-09-secret-scanner-retry.test.ts、awop-09-09-secret-scanner-composition.test.ts、awop-09-09-secret-redaction-preview.test.ts。入力エラーcodeの既存assertを新契約へ更新し、Queue失敗と送信失敗の分類、隔離失敗、検査不能、秘密値を含む例外の非露出、偽造proof、修正後再検査、上限付き再試行、重複送信防止を確認する。
- 報告（未検証）: 実装後の局所検証は型検査、上記の対象テスト、git diff --check。最終SnapshotまたはPR CIでは全体unit、build、および変更したintegration testがCIで実行されることを確認する。今回の契約ではいずれも実行していない。

## Follow-up

- Queue実装の投入・dispatch時の失敗と認可再確認、および実transport・production hostの関連テストを確認するため、src/executionと該当するtests/transportなどをread scopeに追加する。
- productionで隔離内容の取得・修正・再送を接続する経路が別に存在するか確認する。存在しない場合、今回のError置換とは切り分けて要件との差を評価する。
