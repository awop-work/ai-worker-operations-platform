# transport-remaining-guards-audit-20261031 実行Summary

- Task: transport-remaining-guards-audit-20261031
- Worker: slot-1
- Attempt: d297631d-8cae-457b-afea-b360ec582bb1
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-30T22:42:39.551Z

## 実行結果

指定 SHA-256 の Task transport を読み取り専用で部分監査した。複数の独立した判断が同じ条件や状態分岐に混在する箇所と、変更時に維持すべき評価・クエリ・副作用順を特定した。ただし全 3,550 行と関連テスト全体の照合は完了しておらず、網羅的な監査結果ではない。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/runner-transport/task-transport.ts: 指定値 4c9c3e5d9a5f8161aa226cdeab325ec50bcff8a44796c0cd366d76d9dff96d1e と一致。
- read-only source and test inspection: 対象ソース、指定要件、関連テストの一部を確認。テスト実行、DB 接続、ネットワーク接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 観察: src/control-server/runner-transport/task-transport.ts:1035–1057 は runner、session、restore generation の独立した identity 不一致を一つの OR にまとめ、いずれも TASK_TRANSPORT_SESSION_STALE とする。claim は :1096–1112 でこの検査後に outbox を呼び、message は :1137–1146 で identity の後に digest を検査する。分割時は左からの property read と stale 優先、失敗時に outbox・ingress を呼ばない順序を維持する。tests/unit/awop-05-11-c1-task-transport.test.ts:281 は stale session が outbox より先に拒否されることを確認するが、三軸それぞれの独立ケースの網羅は未確認。
- 報告（未検証）: 観察: :653–656、:693–699、:730–736、:785–793 は payload の閉じた shape、command 種別、複数の identity・version・digest を混在させ、null または false を返す。claim 側では :935–958 付近の fallback と :965–969 の checkpoint 検査を経て不正 payload を TASK_TRANSPORT_UNAVAILABLE にする。特に :693–699 は workflow から導出した digest、repository、base commit、content、contract version を同じ失敗に集約する。property の再読や検査順の変更は getter・例外・fallback の実行回数を変え得る。tests/unit/awop-05-11-c1-task-transport.test.ts:416、:482、:1036、:1067 は JSONB 順序、実行 payload、snapshot、Web receipt の一部を保護するが、各軸の独立拒否と query 数は未確認。
- 報告（未検証）: 観察: :965–969 は checkpoint operation と commandKind の一致、および source commandId／operationId の自己参照を一つの拒否にまとめ、CLAIM_PAYLOAD の TASK_TRANSPORT_UNAVAILABLE を返す。:972–978 の workflow reader とその後の digest 再計算より前に拒否する。分離時は両 source identity の OR を変えず、不正入力で workflow reader を呼ばないことを維持する。
- 報告（未検証）: 観察: :2122–2180 は message kind、Task／Execution state、正確な workflow replay、safe-stop、WAITING event を複数 boolean で組み合わせる。通常の不適合は TASK_TRANSPORT_INGRESS_REJECTED。:2122–2129 の replay／expired-stop query は :2159–2170 の project、repository、execution identity 拒否より先に条件付きで実行され、:2184–2241 は replay に応じて lease query の status と acquiredAt を変える。提案: 挙動を変更する作業が発生した場合は、許可される state と replay の組を明示し、query の発行条件と順序を維持する。tests/integration/awop-05-11-c1-task-transport.test.ts:599 は scoped・lease-aware な統合経路、:974 以降は foreign scope、:1055 以降は credential 失効を扱う。各 state の組合せと query 順の保証は未確認。
- 報告（未検証）: 観察: :2253–2292 は cancel／通常の claim・lease 状態、期限、binding、membership、owner、role permission を順に拒否する。各失敗は TASK_TRANSPORT_INGRESS_REJECTED。:2282 の permission query は先行検査成功後のみ実行され、:2267 と :2276 に lease 期限の関連条件がある。検査を一括化すると短絡評価、最新 permission の query、許可される expired safe-stop 例外が変わるリスクがある。欠陥と断定する根拠は確認していない。
- 報告（未検証）: 観察: :2322–2334 は command の存在、project／task／execution／session／generation／schema identity、repository scope、payload 存在を一つの OR にまとめ、TASK_TRANSPORT_INGRESS_REJECTED とする。:2336–2346 の Web provenance binding と digest 検証後、通常 payload → Web receipt → CLI receipt の順で fallback する。順序変更は property read、検証関数の呼出しと受理可能な入力を変え得る。Web receipt の改変拒否は tests/unit/awop-05-11-c1-task-transport.test.ts:1067 にあるが、各 identity の独立拒否は未確認。
- 報告（未検証）: 観察: artifact の :1432–1436 は attachment kind、scan status、media type、body 構造を混在させ、不適合を TASK_TRANSPORT_INGRESS_REJECTED とする。:1563–1598 は audit と artifact の存在、identity、state、payload を比較し MISSING／MATCH／CONFLICT に分類する。:1643–1694 は事前照合、作成、戻り値検査、audit append、失敗時 compensation、再照合の順で、CONFLICT を拒否し MATCH を再送成功とする。tests/integration/awop-05-11-c1-task-transport.test.ts:806–864 は artifact 再送と保存・audit を確認する。各比較項目と compensation 失敗時の網羅は未確認。
- 報告（未検証）: 観察: :2739–2800 は replay、workflow、waiting／cancel safe-stop、command kind と payload を組み合わせる。replay は command 読取後に成功ログを返し、通常 workflow と safe-stop の不適合は拒否する。:2753 および :2802–2827 の provider audit／integration evidence は :2834–2890 の再認可・result 保存 transaction より前に行われる。前段の効果と後段失敗がどう整合するかは依存先の実装が read scope 外のため未確認であり、順序変更の安全性も断定できない。tests/unit/awop-05-11-c1-task-transport.test.ts:856 は Result の duplicate 修復を扱う。
- 報告（未検証）: 観察: event の :2987–2999 と Git report の :3207–3216 は identity、generation または digest、内容を合わせて exact duplicate と判定し、一致なら成功、不一致なら TASK_TRANSPORT_INGRESS_REJECTED。event の :3031–3059 は record の存在・identity と Task／Execution state を別々の拒否へまとめ、:3065 の state transition 後に :3079–3095 の binding 再確認と notification 保存を同一 transaction 内で行う。分離時は duplicate を新規 state 検査より先に扱うことと transaction rollback を維持する。対応テストの詳細は未確認。
- 報告（未検証）: 観察: :3273–3280 は lease heartbeat の payload kind、shape、task／execution identity を同じ拒否にまとめる。:3246–3251 で current session を読んだ後、scoped authorization と heartbeat／lease 更新へ進む。tests/integration/awop-05-11-c1-task-transport.test.ts:920–970 は idle heartbeat と lease 更新を確認するが、各不一致と更新なしの保証は未確認。
- 報告（未検証）: 区別: :904–905 の session の型と同一性、:910–913 の generation の型・範囲・一致、:918–920 の schemaVersion の型・範囲は、それぞれ単一 field の一貫した検証として扱える。:827–839 の action／operation と大文字・小文字の CANCEL は明示的な入力代替であり、OR の存在だけを欠陥としない。:1935 の status／revokedAt、:1941 の status／closedAt も同一 credential／session の有効状態を表す組として評価し、構文だけで分割を要求しない。
- 報告（未検証）: 要件根拠: requirements/05-local-runner.md の 8.4 は切断後の再開と cancel 済み Task の stale Result 拒否、8.6 は各 message で最新の user／project／repository／task／execution と権限の確認、失効 Runner・旧 Execution の更新拒否、再送の重複防止を要求する。上記は主に保守性と変更時の安全性に関する観察であり、現時点で実際の認可欠陥を証明したものではない。

## Follow-up

- 残りのソース全体、特に :317–605、:1061–1034 以外の入口・補助処理、:1231–1362、:1699–1890、:2352–2721、:2902–2974、:3105–3197、:3306–3550 を通読し、混在判断と拒否結果を網羅する。範囲表記の :1061–1034 は逆順のため対象範囲を確定し直す。
- read scope 内の他の transport 利用テスト、特に waiting safe-stop、checkpoint、workflow continuation、provider policy、decision answer、safety queue を調べ、各判断の独立失敗、query 回数、transaction・副作用順、rollback と再送を既存 assertion に対応付ける。
- 依存先実装・正式 Ticket・Protocol は今回の read scope 外のため、監査の完了にそれらが必要と判断される場合は、対象パスを指定して read scope の追加を依頼する。
