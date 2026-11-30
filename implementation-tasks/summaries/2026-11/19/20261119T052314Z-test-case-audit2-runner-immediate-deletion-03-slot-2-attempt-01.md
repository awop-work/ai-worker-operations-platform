# test-case-audit2-runner-immediate-deletion-03 実行Summary

- Task: test-case-audit2-runner-immediate-deletion-03
- Worker: slot-2
- Attempt: 2f2f3e9c-a609-494b-acd8-e4f379929fa2
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T05:23:14.298Z

## 実行結果

固定コミットの11宣言を静的に照合し、10宣言を削除可、1宣言を残すと判定した。Preview共有境界には現行のsrc内呼出元がなく、そのテスト専用の差し替えScannerによる観測は現行配線の障害として扱っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: HEADが指定コミット8b19f239580201c5b686fb65d7850c9439cbde6fと一致。対象宣言、旧台帳、実装、近接テスト、実行入口を静的に照合した。読み取り専用のためテストは実行していない。
- CASE|tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts|260|削除可|現行hostは組み込みCompositionを直接生成して渡し、メソッド欠落やProxyを依存先に注入しない。未設定時の送信拒否は実装にも存在し、この人工的な依存形状表に固有の現行故障観測はない。|src/runtime/remote-cancel-production-host.ts:818; src/transport/transport-session.ts:747; src/transport/transport-session.ts:848; .github/workflows/ci.yml:72; package.json:22: 静的照合
- CASE|tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts|327|削除可|組み込みretryは送達不明で再送せず、固定代替311が配送分類省略時に実Scanner・Compositionを通して送信1回、失敗、session保持と再送阻止を確認する。unknownは同じ正規化後の分岐であり、偽Compositionが成功を返す組合せは現行配線にない。|src/transport/transport-session.ts:237; src/artifacts/artifact-secret-send-retry.ts:450; tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts:311; .github/workflows/ci.yml:72; package.json:22: 静的照合
- CASE|tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts|369|削除可|実Compositionはsession無効化指定で再試行を止める。固定代替293が実Scanner・Compositionで送信1回、失敗とsession退役を確認する。偽Compositionが追加callbackや成功結果を返す経路は現行hostにない。|src/artifacts/artifact-secret-send-retry.ts:450; src/runtime/remote-cancel-production-host.ts:818; tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts:293; .github/workflows/ci.yml:72; package.json:22: 静的照合
- CASE|tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts|494|削除可|偽のtransport分類を持つ例外は差し替えCompositionが作る。現行の例外処理は例外内容を採用せず定型エラーに変換し、実channel失敗の退役と送信回数は固定代替293・350、検査拒否時のchannel呼出0回は569が確認する。|src/transport/transport-session.ts:756; src/transport/transport-session.ts:777; tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts:293; tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts:350; tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts:569; .github/workflows/ci.yml:72; package.json:22: 静的照合
- CASE|tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts|511|削除可|実際のchannel呼出なしに偽のsendFailureを申告するCompositionは現行hostにない。実装は結果中の申告でなくcallback内の実失敗を記録して分類し、固定代替569が送信前の拒否とchannel呼出0回を確認する。|src/runtime/remote-cancel-production-host.ts:818; src/transport/transport-session.ts:754; src/transport/transport-session.ts:783; tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts:569; .github/workflows/ci.yml:72; package.json:22: 静的照合
- CASE|tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts|525|削除可|channelがsession無効化を要求した実失敗はCompositionのblocked結果より優先される。固定代替293は実Scanner・Compositionで無効化失敗、channel呼出1回とsession退役を検証する。この宣言の異なるblocked結果は偽Compositionによるもの。|src/transport/transport-session.ts:763; src/transport/transport-session.ts:781; src/artifacts/artifact-secret-send-retry.ts:450; tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts:293; .github/workflows/ci.yml:72; package.json:22: 静的照合
- CASE|tests/unit/awop-09-09-secret-redaction-preview.test.ts|168|残す|伏字候補のIDを指定した再検査で、同じ候補IDとArtifact IDを持つPASSEDの送信可能Artifactが返る観測がある。IDや状態の取り違えは別Artifactの誤送信につながる。固定代替retry:385は順序と伏字後の送信を確認するが、返却候補のArtifact IDとPASSEDの対応は確認しない。|src/artifacts/artifact-secret-redaction.ts:663; src/artifacts/artifact-secret-redaction.ts:697; tests/unit/awop-09-09-secret-scanner-retry.test.ts:385; requirements/09-interface-and-artifacts.md:222; .github/workflows/ci.yml:72; package.json:22: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-composition.test.ts|176|削除可|単独scanの偽ScannerにmetadataDigest不一致を返させるテスト。現行srcにPreview共有境界の呼出元はなく、組み込みCompositionのreceiptは入力からdigestを作るため、この不一致を返す接続は存在しない。現行の自動送信ではsnapshotとdigestを固定代替で検査する。|src/artifacts/artifact-preview-share.ts:913; src/artifacts/artifact-preview-share.ts:1027; src/artifacts/artifact-secret-composition.ts:294; tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts:433; tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts:477; .github/workflows/ci.yml:72; package.json:22: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-composition.test.ts|203|削除可|単独scanと偽transportを差し替えたPreview共有境界の例外変換を検査するが、その境界に現行src内の呼出元はない。現在接続された自動送信ではchannel例外を定型失敗へ変換し、固定代替350が秘密を含む例外、退役、送信1回を確認する。|src/artifacts/artifact-preview-share.ts:913; src/artifacts/artifact-preview-share.ts:1027; src/transport/transport-session.ts:227; tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts:350; .github/workflows/ci.yml:72; package.json:22: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-composition.test.ts|257|削除可|偽のcombined Scannerが分類偽装や配送例外の包み直しを行う構成で、現行srcにPreview共有境界の呼出元はない。配送不明後の再送阻止は固定代替290が実Compositionで検証する。|src/artifacts/artifact-preview-share.ts:913; src/artifacts/artifact-preview-share.ts:1023; tests/unit/awop-09-09-secret-scanner-composition.test.ts:290; .github/workflows/ci.yml:72; package.json:22: 静的照合
- CASE|tests/unit/awop-09-09-secret-scanner-composition.test.ts|384|削除可|偽combined Scannerが変更済み本文をcallbackに渡し、未完了送信中に偽結果を返す構成。現行srcにPreview共有境界の呼出元はなく、組み込みCompositionはScannerの送信対象と入力の本文・metadataを照合する。自動送信の変更防止は固定代替433が検査する。|src/artifacts/artifact-preview-share.ts:913; src/artifacts/artifact-preview-share.ts:974; src/artifacts/artifact-secret-composition.ts:271; tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts:433; .github/workflows/ci.yml:72; package.json:22: 静的照合

## Findings

- 報告（未検証）: 旧台帳の移設条件を確認した。削除可の判定は、既存の固定代替または現行配線では対象の人工的な観測が発生しないことに基づく。
- 報告（未検証）: Preview共有境界の判定は、調査したrunner/src内に本番呼出元がない現状に依存する。将来その入口を接続する場合の受入判定ではない。
- 報告（未検証）: 全対象はpackage.jsonのunit収集対象で、CIもcompile後に同じunit入口を実行する。実行結果の確認は行っていない。

## Follow-up

- なし
