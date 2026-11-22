# test-case-audit2-runner-artifact-redaction-quarantine 実行Summary

- Task: test-case-audit2-runner-artifact-redaction-quarantine
- Worker: slot-2
- Attempt: a1cdd888-d76f-43ff-8ff3-7c6d50e299a6
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-19T01:29:22.851Z

## 実行結果

固定コミット 8b19f239580201c5b686fb65d7850c9439cbde6f を確認し、指定された45宣言をそれぞれ判定した。Installed Runner は Scanner と Composition を Transport に接続している一方、Preview 境界と一部の合成された異常入力については、Installed Runner からの利用経路またはサポート契約を確認できず、削除可否を未判定とした。リポジトリの変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-09-09-secret-scan-quarantine.test.ts|56|残す|本文とメタデータの既知形式検出時、送信を止めて両方の検出結果を隔離する必要がある。Composition 側の検出テストは detector を差し替えている|src/artifacts/artifact-secret-scanner.ts:549、src/artifacts/artifact-secret-scanner.ts:992、tests/unit/awop-09-09-secret-scanner-composition.test.ts:152、spec/requirements/09-interface-and-artifacts.md:222: 判定済み
- CASE|tests/unit/awop-09-09-secret-scan-quarantine.test.ts|90|残す|安全なデータを送信し、送信側による変更で検査済み結果が変わらないことを確認する。破綻すると検査済みデータの同一性を失う|src/artifacts/artifact-secret-scanner.ts:588、src/artifacts/artifact-secret-scanner.ts:1024、tests/unit/awop-09-09-secret-scanner-composition.test.ts:97: 判定済み
- CASE|tests/unit/awop-09-09-secret-scan-quarantine.test.ts|115|残す|検出器が失敗した場合に隔離し、送信しない。Composition の同種テストは送信停止を確認するが隔離状態を確認しない|src/artifacts/artifact-secret-scanner.ts:992、src/artifacts/artifact-secret-scanner.ts:1053、tests/unit/awop-09-09-secret-scanner-composition.test.ts:509、spec/requirements/12-acceptance-scenarios.md:277: 判定済み
- CASE|tests/unit/awop-09-09-secret-scan-quarantine.test.ts|142|残す|Queue の拒否で検査成功と誤認せず送信を止める。Composition 側の失敗テストは境界の failureCode を確認しない|src/artifacts/artifact-secret-scanner.ts:1199、tests/unit/awop-09-09-secret-scanner-composition.test.ts:530: 判定済み
- CASE|tests/unit/awop-09-09-secret-scan-quarantine.test.ts|165|残す|対象外の収集フィールドを受けたとき Queue に渡す前に拒否する。破綻すると選択範囲を超えるデータを扱う|src/artifacts/artifact-secret-scanner.ts:287、src/artifacts/artifact-secret-scanner.ts:412、spec/requirements/09-interface-and-artifacts.md:222: 判定済み
- CASE|tests/unit/awop-09-09-secret-scan-quarantine.test.ts|180|残す|循環メタデータをシリアライズできない場合に検査対象として受理しない。検査不能データを成功扱いする故障を防ぐ|src/artifacts/artifact-secret-scanner.ts:312、src/artifacts/artifact-secret-scanner.ts:398、spec/requirements/09-interface-and-artifacts.md:224: 判定済み
- CASE|tests/unit/awop-09-09-secret-scan-quarantine.test.ts|192|残す|送信例外と Queue 拒否を区別し、例外内容を返さない。失敗分類の混同は再試行判断を誤らせる|src/artifacts/artifact-secret-scanner.ts:1024、src/artifacts/artifact-secret-scanner.ts:1199、tests/unit/awop-09-09-secret-scan-quarantine.test.ts:423: 判定済み
- CASE|tests/unit/awop-09-09-secret-scan-quarantine.test.ts|211|残す|検出器と隔離保存の両方が失敗しても送信せず、内部例外を返さない。227行は検出成功後の保存失敗であり入口が異なる|src/artifacts/artifact-secret-scanner.ts:1053、src/artifacts/artifact-secret-scanner.ts:1059、tests/unit/awop-09-09-secret-scan-quarantine.test.ts:227: 判定済み
- CASE|tests/unit/awop-09-09-secret-scan-quarantine.test.ts|227|残す|検出済みデータの隔離保存が失敗しても送信しない。211行は検出器失敗から始まる|src/artifacts/artifact-secret-scanner.ts:1047、src/artifacts/artifact-secret-scanner.ts:1059、tests/unit/awop-09-09-secret-scan-quarantine.test.ts:211: 判定済み
- CASE|tests/unit/awop-09-09-secret-scan-quarantine.test.ts|246|残す|Queue が操作を実行せず不正な結果を返しても検査成功や送信成功にしない。未検査送信を防ぐ|src/artifacts/artifact-secret-scanner.ts:1147、src/artifacts/artifact-secret-scanner.ts:1199: 判定済み
- CASE|tests/unit/awop-09-09-secret-scan-quarantine.test.ts|264|残す|検査証明を発行 Scanner と本文・メタデータ・Artifact ID に結び付ける。異なる内容や発行元による送信を防ぐ|src/artifacts/artifact-secret-scanner.ts:605、src/artifacts/artifact-secret-scanner.ts:631、tests/unit/awop-09-09-secret-scanner-retry.test.ts:1753: 判定済み
- CASE|tests/unit/awop-09-09-secret-scan-quarantine.test.ts|286|残す|正当な証明のコピーを受け入れつつ偽造や別スキャン結果の差し替えを拒否する。再試行側の近いテストは Queue の結果差し替えを検証しない|src/artifacts/artifact-secret-scanner.ts:1159、tests/unit/awop-09-09-secret-scanner-retry.test.ts:1753: 判定済み
- CASE|tests/unit/awop-09-09-secret-scan-quarantine.test.ts|315|未判定|特殊なバイト列オブジェクトのコピー時に検査証明と送信対象が食い違う故障を確認するが、この入力が実製品の呼出境界で到達可能か、同境界での対応が契約上必要かの根拠が不足している|src/artifacts/artifact-secret-scanner.ts:631、src/transport/transport-session.ts:738、tests/unit/awop-09-09-secret-scanner-retry.test.ts:1793: 判定済み
- CASE|tests/unit/awop-09-09-secret-scan-quarantine.test.ts|337|残す|Scope 認可の Queue が操作を実行せず確定した場合や遅延実行した場合に認可を成立させない。誤認するとキャッシュ済み結果へのアクセスを許す|src/artifacts/artifact-secret-scanner.ts:1101、tests/unit/awop-09-09-secret-scanner-retry.test.ts:860: 判定済み
- CASE|tests/unit/awop-09-09-secret-scan-quarantine.test.ts|359|残す|検査後の別送信 Queue が不正な応答を返す場合に送信成功としない。246行は検査自体の Queue 結果を対象とする|src/artifacts/artifact-secret-scanner.ts:1266、tests/unit/awop-09-09-secret-scan-quarantine.test.ts:246: 判定済み
- CASE|tests/unit/awop-09-09-secret-scan-quarantine.test.ts|380|残す|検査完了前に Queue が返った後、遅れて検査が終わっても送信させない。破綻すると呼出元が失敗を受け取った後に送信される|src/artifacts/artifact-secret-scanner.ts:1216、src/artifacts/artifact-secret-scanner.ts:1228: 判定済み
- CASE|tests/unit/awop-09-09-secret-scan-quarantine.test.ts|402|残す|Queue が検査結果の本文を返却前に変更した場合に証明を無効化する。変更後の未検査データの送信を防ぐ|src/artifacts/artifact-secret-scanner.ts:1159、src/artifacts/artifact-secret-scanner.ts:1171、tests/unit/awop-09-09-secret-scan-quarantine.test.ts:264: 判定済み
- CASE|tests/unit/awop-09-09-secret-scan-quarantine.test.ts|423|残す|検査済み証明の送信で送信例外と Queue 拒否を区別し、例外内容を隠す。192行は scanAndSend 経路であり別の送信入口である|src/artifacts/artifact-secret-scanner.ts:1266、tests/unit/awop-09-09-secret-scan-quarantine.test.ts:192、src/artifacts/artifact-secret-send-retry.ts:831: 判定済み
- CASE|tests/unit/awop-09-09-secret-scan-quarantine.test.ts|449|残す|送信完了後に Queue が結果を変更または例外化しても完了を保持する。失敗扱いすると重複送信を招く|src/artifacts/artifact-secret-scanner.ts:1247、src/artifacts/artifact-secret-scanner.ts:1310、tests/unit/awop-09-09-secret-scanner-composition.test.ts:595: 判定済み
- CASE|tests/unit/awop-09-09-secret-scan-quarantine.test.ts|485|残す|送信コールバック未実行または失敗時に Queue の結果が成功を偽っても成功扱いしない。両方の Scanner 送信入口を確認する|src/artifacts/artifact-secret-scanner.ts:1216、src/artifacts/artifact-secret-scanner.ts:1282、tests/unit/awop-09-09-secret-scanner-retry.test.ts:1543: 判定済み
- CASE|tests/unit/awop-09-09-secret-scan-quarantine.test.ts|524|残す|送信中に Queue が早期確定または操作を重複実行しても、結果を待ち送信を一度に抑える。破綻すると重複配送や不確実な結果になる|src/artifacts/artifact-secret-scanner.ts:1223、src/artifacts/artifact-secret-scanner.ts:1289、tests/unit/awop-09-09-secret-scanner-retry.test.ts:1581: 判定済み
- CASE|tests/unit/awop-09-09-secret-scan-quarantine.test.ts|568|残す|送信完了後に Queue が返却証明を変更しても呼出元には元の検査済み内容を返す。402行は送信前の検査結果改変を扱う|src/artifacts/artifact-secret-scanner.ts:588、src/artifacts/artifact-secret-scanner.ts:1247、tests/unit/awop-09-09-secret-scan-quarantine.test.ts:402: 判定済み
- CASE|tests/unit/awop-09-09-secret-scanner-composition.test.ts|97|残す|Preview の確定で選択本文とメタデータを検査し、その本文を Transport に渡す。食い違うと未検査データを送る|src/artifacts/artifact-secret-composition.ts:324、spec/requirements/09-interface-and-artifacts.md:222: 判定済み
- CASE|tests/unit/awop-09-09-secret-scanner-composition.test.ts|152|残す|検出結果が Composition を経由して Preview の Transport まで到達しないことを確認する。Scanner 単体の送信停止だけでは接続部分を確認できない|src/artifacts/artifact-secret-composition.ts:324、tests/unit/awop-09-09-secret-scan-quarantine.test.ts:56: 判定済み
- CASE|tests/unit/awop-09-09-secret-scanner-composition.test.ts|176|未判定|別のメタデータに対応する検査 receipt を拒否し、未検査データ送信を防ぐ。ただし偽 Scanner を受ける Preview 境界の実運用接続と許容契約の根拠が不足している|src/artifacts/artifact-preview-share.ts:948、src/artifacts/artifact-preview-share.ts:1024、src/artifacts/artifact-secret-composition.ts:324: 判定済み
- CASE|tests/unit/awop-09-09-secret-scanner-composition.test.ts|203|未判定|Scanner または Transport が例外を返す場合の例外秘匿と送信停止を確認する。偽 Scanner を受ける Preview 境界が製品で利用される接続の根拠が不足している|src/artifacts/artifact-preview-share.ts:948、src/artifacts/artifact-preview-share.ts:971、src/transport/transport-session.ts:777: 判定済み
- CASE|tests/unit/awop-09-09-secret-scanner-composition.test.ts|231|未判定|合成 Scanner 経由で送信結果が不明になった後の再送を阻止する。実 Composition の290行と異なり偽 Scanner に対する互換契約が必要か確認できない|tests/unit/awop-09-09-secret-scanner-composition.test.ts:290、src/artifacts/artifact-preview-share.ts:948: 判定済み
- CASE|tests/unit/awop-09-09-secret-scanner-composition.test.ts|257|未判定|偽装・包み直された例外で未送信と誤認し再送しないことを確認する。合成 Scanner が実運用で差し替え可能かの根拠が不足している|src/artifacts/artifact-preview-share.ts:948、tests/unit/awop-09-09-secret-scanner-composition.test.ts:290: 判定済み
- CASE|tests/unit/awop-09-09-secret-scanner-composition.test.ts|290|残す|実 Composition で送信例外後の結果不明を保持し、再確認時の重複配送を防ぐ|src/artifacts/artifact-secret-composition.ts:324、src/artifacts/artifact-secret-send-retry.ts:358、src/transport/transport-session.ts:761: 判定済み
- CASE|tests/unit/awop-09-09-secret-scanner-composition.test.ts|317|残す|送信関数が呼出前に消失し未送信と確定できた場合、復旧後に再試行できる。結果不明時の再試行禁止とは異なる|src/artifacts/artifact-secret-composition.ts:379、tests/unit/awop-09-09-secret-scanner-composition.test.ts:290: 判定済み
- CASE|tests/unit/awop-09-09-secret-scanner-composition.test.ts|346|未判定|Composition の透過ラッパー越しでも未送信から復旧できることを確認する。Installed Runner がこのラッパー形態を使用またはサポートする証拠が不足している|tests/unit/awop-09-09-secret-scanner-composition.test.ts:317、src/runtime/remote-cancel-production-host.ts:818: 判定済み
- CASE|tests/unit/awop-09-09-secret-scanner-composition.test.ts|366|未判定|送信コールバックを置換したラッパーに未送信の証拠を与えず、重複配送を避ける。置換ラッパーの実利用または公開契約の根拠が不足している|tests/unit/awop-09-09-secret-scanner-composition.test.ts:346、src/artifacts/artifact-secret-composition.ts:379: 判定済み
- CASE|tests/unit/awop-09-09-secret-scanner-composition.test.ts|384|未判定|合成 Scanner による内容変更と送信中の再確認を拒否し、未検査送信と重複配送を防ぐ。偽 Scanner が Preview 境界に到達する製品経路の根拠が不足している|src/artifacts/artifact-preview-share.ts:948、tests/unit/awop-09-09-secret-scanner-retry.test.ts:1581: 判定済み
- CASE|tests/unit/awop-09-09-secret-scanner-composition.test.ts|401|未判定|コールバック入力の読み取り中に再入された場合の重複配送を防ぐ。特殊な入力を渡す Scanner の実利用経路と対応契約が不足している|src/artifacts/artifact-preview-share.ts:948、tests/unit/awop-09-09-secret-scanner-composition.test.ts:384: 判定済み
- CASE|tests/unit/awop-09-09-secret-scanner-composition.test.ts|424|未判定|不正なコールバック入力の拒否後に正当な入力を処理できることを確認する。合成 Scanner の再呼出をサポートする契約の根拠が不足している|src/artifacts/artifact-preview-share.ts:948、tests/unit/awop-09-09-secret-scanner-composition.test.ts:401: 判定済み
- CASE|tests/unit/awop-09-09-secret-scanner-composition.test.ts|437|未判定|確認終了後の遅延コールバックによる送信を防ぐ。合成 Scanner の遅延呼出が実製品境界で発生し得るかの根拠が不足している|src/artifacts/artifact-preview-share.ts:948、tests/unit/awop-09-09-secret-scanner-retry.test.ts:1827: 判定済み
- CASE|tests/unit/awop-09-09-secret-scanner-composition.test.ts|450|残す|公開 Preview sender の戻り値を応答として扱い、送信例外を未送信の証拠としない。誤分類すると再送により重複する|src/artifacts/artifact-secret-composition.ts:379、tests/unit/awop-09-09-secret-scanner-retry.test.ts:123: 判定済み
- CASE|tests/unit/awop-09-09-secret-scanner-composition.test.ts|473|未判定|偽 Scanner が信頼済み Preview 接続を名乗って成功を偽ることを防ぐ。偽 Scanner を注入できる製品経路とその信頼境界の根拠が不足している|src/artifacts/artifact-preview-share.ts:138、src/artifacts/artifact-preview-share.ts:948: 判定済み
- CASE|tests/unit/awop-09-09-secret-scanner-composition.test.ts|489|未判定|送信関数の取得自体に副作用がある場合、未送信と誤認して再送しない。副作用を持つ Transport getter が実際に許容される契約の根拠が不足している|src/artifacts/artifact-preview-share.ts:948、tests/unit/awop-09-09-secret-scanner-composition.test.ts:317: 判定済み
- CASE|tests/unit/awop-09-09-secret-scanner-composition.test.ts|509|残す|検出器失敗が実 Composition を通って Preview の Transport 送信停止につながることを確認する。Scanner 単体テストは接続部分を確認しない|tests/unit/awop-09-09-secret-scan-quarantine.test.ts:115、src/artifacts/artifact-secret-composition.ts:324: 判定済み
- CASE|tests/unit/awop-09-09-secret-scanner-composition.test.ts|530|残す|Queue 失敗時に実 Composition を通る Preview 送信を止める。失敗を検査完了と誤認すると未検査データが送られる|tests/unit/awop-09-09-secret-scan-quarantine.test.ts:142、src/artifacts/artifact-secret-composition.ts:324、spec/requirements/09-interface-and-artifacts.md:228: 判定済み
- CASE|tests/unit/awop-09-09-secret-scanner-composition.test.ts|549|残す|不正な Scanner 設定と送信関数を拒否する。構成失敗の見逃しや不正な送信呼出を防ぐ|src/artifacts/artifact-secret-composition.ts:393、src/artifacts/artifact-secret-composition.ts:407: 判定済み
- CASE|tests/unit/awop-09-09-secret-scanner-composition.test.ts|560|残す|明示的な未送信が続く場合に上限まで再試行し、成功や完了としない。retry 単体の近いケースは成功回復または異なる失敗結果を扱う|src/artifacts/artifact-secret-composition.ts:407、tests/unit/awop-09-09-secret-scanner-retry.test.ts:204、tests/unit/awop-09-09-secret-scanner-retry.test.ts:220: 判定済み
- CASE|tests/unit/awop-09-09-secret-scanner-composition.test.ts|578|残す|Composition の sender が例外を投げたとき結果不明として再送せず、例外内容を返さない。戻り値による明示的な未送信とは異なる|src/artifacts/artifact-secret-composition.ts:393、tests/unit/awop-09-09-secret-scanner-retry.test.ts:123、src/transport/transport-session.ts:761: 判定済み
- CASE|tests/unit/awop-09-09-secret-scanner-composition.test.ts|595|残す|送信完了後に Queue が例外を返しても Composition が成功を保持し、後続呼出で二重送信しない。Scanner 単体の449行には Composition の重複呼出がない|tests/unit/awop-09-09-secret-scan-quarantine.test.ts:449、src/artifacts/artifact-secret-send-retry.ts:350: 判定済み
- git rev-parse HEAD; git status --short: HEAD は指定コミットと一致し、作業ツリーに差分は表示されなかった。読み取り専用の調査のみを実施した。

## Findings

- 報告（未検証）: 確認した仕様では、送信直前に選択された本文・メタデータ・添付を検査し、検出または検査未完了時は隔離して送信しない。修正後の再送が許される（spec/requirements/09-interface-and-artifacts.md:222、:224）。
- 報告（未検証）: Installed Runner は実行枠 Queue から Scanner と Composition を作成し、Transport に渡す。Transport は Artifact の送信前に Composition を通し、送信結果が不明な場合の再送を抑止する（src/runtime/remote-cancel-production-host.ts:803、:818、src/transport/transport-session.ts:738）。
- 報告（未検証）: 隔離後の修正候補は再検査してから送る別経路があり、その順序は既存の合成テストでも扱われる。ただし、これらの確認だけでは Installed Runner から Preview・再送 UI までの接続を証明できない（src/artifacts/artifact-secret-redaction.ts:611、src/artifacts/artifact-secret-send-retry.ts:680、tests/unit/awop-09-09-secret-scanner-retry.test.ts:385）。
- 報告（未検証）: テスト実行や隔離環境の準備は依頼範囲外のため、実行結果は確認していない。

## Follow-up

- 未判定ケースの判断には、Preview 境界の Installed Runner からの呼出経路と、Scanner・Transport のラッパーや特殊な入力をサポートする公開契約が必要。
