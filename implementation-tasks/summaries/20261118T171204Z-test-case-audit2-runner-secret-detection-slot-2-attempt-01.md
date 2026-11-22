# test-case-audit2-runner-secret-detection 実行Summary

- Task: test-case-audit2-runner-secret-detection
- Worker: slot-2
- Attempt: edb2f767-c72a-4ab2-affa-bca25c70e74a
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-18T17:12:04.672Z

## 実行結果

固定コミットの一致を確認し、先頭13宣言を静的に照合した。残り57宣言はテスト本体、製品経路、近い代替ケースの照合が不足しているため未判定。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short; git cat-file -e 8b19f239580201c5b686fb65d7850c9439cbde6f^{commit}: HEADは指定コミットと一致し、作業ツリーの変更は表示されなかった。
- 静的照合: 実行環境を準備していないため、テストや製品を実行していない。
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|97|残す|完了済みArtifactと異なる内容または認可範囲でキャッシュを再利用すると、未検査の内容を完了扱いする、または応答を越境開示する|src/artifacts/artifact-secret-send-retry.ts:175、spec/requirements/09-interface-and-artifacts.md:222: 確認
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|123|残す|配送結果が不明の送信後に再送すると重複送信する。結合・分離両経路を対象にする|src/artifacts/artifact-secret-send-retry.ts:450、src/artifacts/artifact-secret-send-retry.ts:522: 確認
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|142|残す|配送状態が省略された失敗を未送信と誤認すると、直接送信や候補送信で重複する|src/artifacts/artifact-secret-send-retry.ts:320、src/artifacts/artifact-secret-send-retry.ts:522: 確認
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|166|残す|未送信が確定した失敗で試行回数を使い切った後、回復時にも送れなければ必要Artifactが停止し続ける|src/artifacts/artifact-secret-send-retry.ts:450、spec/requirements/09-interface-and-artifacts.md:226: 確認
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|187|残す|セッション無効化を伴う送信失敗後に同じセッションで再試行すると、無効な接続を継続利用する|src/artifacts/artifact-secret-send-retry.ts:450: 確認
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|204|残す|セッション有効かつ未送信確定の一時失敗後に再試行できないと、回復可能なArtifact送信が止まる|src/artifacts/artifact-secret-send-retry.ts:450: 確認
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|220|残す|未送信の再試行中に後続のセッション無効化結果を失うと、呼び出し側がセッションを継続利用する|src/artifacts/artifact-secret-send-retry.ts:450、src/artifacts/artifact-secret-send-retry.ts:492: 確認
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|239|残す|送信例外を信頼済み失敗として解釈すると、配送不明なのに再利用可能と扱う、または例外内容を結果へ露出する|src/artifacts/artifact-secret-send-retry.ts:309: 確認
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|252|未判定|配送不明後に呼び出し側の追加引数で再送が可能になる場合は重複送信につながるが、実際の呼び出し経路と同じ条件を保証する代替ケースの照合が不足|src/artifacts/artifact-secret-send-retry.ts:350、src/artifacts/artifact-secret-send-retry.ts:522: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|271|残す|検査Queueが失敗し続けたときに送信成功結果だけを信頼すると、未検査データを送信する|src/artifacts/artifact-secret-send-retry.ts:471、spec/requirements/09-interface-and-artifacts.md:224: 確認
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|285|残す|検査Queueの一時失敗後に検査を再試行できない、または合格前に送ると、送信停止または未検査送信になる|src/artifacts/artifact-secret-send-retry.ts:471、src/artifacts/artifact-secret-send-retry.ts:526: 確認
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|322|残す|結合経路の送信再試行で検査順序や回数制限が崩れると、検査と送信の順序違反または過剰な再送が生じる|src/artifacts/artifact-secret-send-retry.ts:429、src/artifacts/artifact-secret-send-retry.ts:471: 確認
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|356|残す|未送信が確定した送信失敗を繰り返した後に必須Artifactを完了扱いすると、後続工程が必要な成果物なしで進む|src/artifacts/artifact-secret-send-retry.ts:514、spec/requirements/09-interface-and-artifacts.md:226: 確認
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|385|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:385: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|413|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:413: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|448|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:448: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|475|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:475: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|495|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:495: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|574|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:574: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|620|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:620: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|664|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:664: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|678|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:678: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|691|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:691: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|710|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:710: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|736|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:736: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|764|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:764: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|810|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:810: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|838|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:838: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|860|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:860: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|972|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:972: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|991|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:991: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1071|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1071: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1113|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1113: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1166|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1166: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1200|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1200: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1221|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1221: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1268|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1268: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1302|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1302: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1342|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1342: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1363|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1363: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1390|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1390: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1415|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1415: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1436|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1436: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1456|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1456: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1480|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1480: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1499|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1499: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1543|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1543: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1581|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1581: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1625|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1625: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1662|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1662: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1696|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1696: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1733|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1733: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1753|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1753: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1793|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1793: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1827|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1827: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1861|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1861: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1918|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1918: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1964|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1964: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|1987|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:1987: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2019|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:2019: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2048|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:2048: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2078|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:2078: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2102|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:2102: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2128|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:2128: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2168|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:2168: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2196|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:2196: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2230|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:2230: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2254|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:2254: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2274|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:2274: 未判定
- CASE|tests/unit/awop-09-09-secret-scanner-retry.test.ts|2300|未判定|発生条件と故障時の影響、代替テストの照合が不足|tests/unit/awop-09-09-secret-scanner-retry.test.ts:2300: 未判定

## Findings

- 報告（未検証）: 観測: 本番HostはScannerをArtifact compositionに組み込み、transportへ渡す（src/runtime/remote-cancel-production-host.ts:818）。
- 報告（未検証）: 観測: 要件は送信前検査、検査不能時の隔離、必須Artifactの検査・送信完了前の工程移行禁止を定める（spec/requirements/09-interface-and-artifacts.md:222）。
- 報告（未検証）: 提案: 判定済みの残すケースは、同じ発生条件と観測を持つ具体的な代替を照合するまで削除しない。
- 報告（未検証）: 未解決: 252行と385行以降は、各テスト本体から製品経路に至る条件と近接ケースの比較を完了していない。

## Follow-up

- 未判定の各宣言について、テスト本体、対応するScanner・retry・redactionの実装経路、近い代替テストを照合する。
