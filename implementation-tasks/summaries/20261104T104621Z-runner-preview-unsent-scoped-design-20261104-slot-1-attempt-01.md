# runner-preview-unsent-scoped-design-20261104 実行Summary

- Task: runner-preview-unsent-scoped-design-20261104
- Worker: slot-1
- Attempt: 1e4f7478-d94b-487f-af4e-bc6d55412dbb
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-04T10:46:21.386Z

## 実行結果

指定範囲の静的調査に基づき、Preview と Composition の専用接続で送信前の設定不備を明示結果として扱う案を提示する。公開 scanAndSend の任意 sender は従来どおり信頼しない。指定範囲外の直接利用者と Preview 専用テストを確認できないため、全利用者の特定と互換性の確定は未完了。

## 変更Path

- なし

## 検証

- 指定された要件、Summary、Runner の artifacts／execution、および指定テストの静的調査: 実施。テスト、実装、外部接続は実行していない。

## Findings

- 報告（未検証）: 観測・要件: requirements/09-interface-and-artifacts.md:218-228 は、共有前の表示と確認、送信直前の本文・Metadata・添付の Secret 検査、検出または検査失敗時の隔離、Queue 上限時の待機を要求する。送信前の設定不備をどう分類するかという内部 API は、この要件から直接は定まらない。
- 報告（未検証）: 観測・所有境界: src/artifacts/artifact-preview-share.ts:130-164, 943-1004 の公開 scanner adapter は任意の scanAndSend と、任意値を返す sender を受け付ける。Preview が作った callback は transport のメソッド不在だけを configuration とし、例外と callback の組を WeakMap に登録する。getter または transport 呼び出しの失敗は transport failure とする。scan-only 経路は receipt を検証してから Preview 自身が送る。
- 報告（未検証）: 観測・Composition: src/artifacts/artifact-secret-composition.ts:174-215, 236-257, 276-287, 340-392 は確認済み入力、digest、repository を含む scope を作り、発行 sendable の ID・Metadata・本文を照合する。公開 scanAndSend は任意 sender の成功値を response として扱い、WeakMap で同じ Preview callback に結び付いた例外だけを not-sent に変換する。任意 sender の例外は不確定となる。
- 報告（未検証）: 観測・retry: src/artifacts/artifact-secret-send-retry.ts:400-485 は送信前に scanner authorization と発行証明を再検証し、明示 not-sent かつ session 有効の失敗だけを上限内で再試行する。Scanner が callback の完了前に戻っても送信処理を待ち、送信後に Scanner の結果が不正または失敗なら不確定として重複を抑止する。src/artifacts/artifact-secret-scanner.ts:223-227 の発行証明・owner・Queue 等の WeakMap は別のセキュリティ境界であり、削除対象ではない。
- 報告（未検証）: 提案・接続: Composition に Preview 専用の接続 factory を追加し、Preview が所有する transport object を明示的に渡して専用 scanner adapter を得る。factory 内の非公開クロージャが transport のメソッド解決と呼び出しを直接所有し、成功、メソッド不在による送信前設定不備、呼び出し／getter 失敗を判別結果として返す。Composition は設定不備だけを既存の { ok: false, invalidateSession: false, delivery: "not-sent" } に写像し、その他の失敗を unknown にする。任意 callback の戻り値や例外を判別結果として解釈せず、エラー identity の登録も移設もしない。
- 報告（未検証）: 提案・公開契約: 既存の Composition.scanAndSend(input, sender) は残し、sender の戻り値は従来どおり任意の成功 response、例外は unknown とする。構造的な not-sent に見える戻り値も成功 response として扱う。専用 factory が受け取る transport は信頼されたローカル構成要素であり、任意 sender に未送信を自己申告させる API ではない。Preview の既存の構造的 fake scanner 経路と scan-only 経路は維持する。
- 報告（未検証）: 提案・実装上の条件: 専用 adapter は確認後の既存 scanAndSend 経路で使用し、実際の transport 呼び出しを Preview が観測できる callback 契約と receipt／digest 検証を維持する必要がある。具体的には Preview 側に専用接続を受け取る明示的な構成口を設け、factory が作る adapter とその送信 callback を一組として渡す。一般の構造的 scanner が専用 outcome を申告できるようにしてはならない。実装時にはこの接続の型と所有関係を確定し、公開の任意 sender が専用 outcome 経路に入り込めないことを確認する。
- 報告（未検証）: 提案・変更箇所: src/artifacts/artifact-preview-share.ts の WeakMap と判定関数を削除し、専用接続と transport 解決を共有できる最小の内部契約を追加する。src/artifacts/artifact-secret-composition.ts で専用 factory と outcome 写像を追加し、公開 scanAndSend から WeakMap 照合を削除する。既存 retry、scanner、scope authorization のコードと証明は変更しない。tests/unit/awop-09-09-secret-scanner-composition.test.ts の実 Composition 接続を更新し、既存の構造的 fake は公開契約のまま残す。指定された他の3テストは現時点で変更の必要を確認していない。
- 報告（未検証）: 提案・順序付き fake ケース: 1) scan 中に sender が消失し、上限まで送信回数0、復旧後は1回だけ成功。2) transport が受理後に例外を投げ、後続確認でも送信回数が増えない。3) 公開 sender が not-sent 形の値を返す場合はその値を response とし、同じ形の例外を投げる場合は unknown。4) 専用接続以外の fake scanner が outcome を偽装しても retry の未送信根拠にならない。5) callback 未完了で Scanner が戻る場合、送信後に Scanner／Queue が失敗する場合の待機と重複抑止。6) scope、scanner owner、本文・Metadata のすり替え、検出・検査失敗、確認拒否、例外内の秘密値の非露出を既存テストと併せて確認する。
- 報告（未検証）: 既存の制限: tests/unit/awop-09-09-secret-scanner-composition.test.ts:238-295 の任意 fake combined scanner は transport 失敗後の再確認を許す一方、同:297-326 の実 Composition は送信不確定を保持する。これは既存の信頼・実装差であり、要件から新たに導いた保証ではない。また transport の getter 自体が副作用を起こす可能性は、現在のメソッド不在判定だけでは排除できない。
- 報告（未検証）: 調査範囲: 指定範囲内で Preview 用 scanAndSend の本番呼び出しは Preview の readScannerAndSend から Composition の実装への構造的接続であり、指定テストでは composition テストに直接の fake がある。retry／quarantine／task-transport テストの同名呼び出しは主に別の Secret Scanner 境界である。指定範囲外の直接 Preview テストや利用者は確認していない。

## Follow-up

- 実装前に、Preview の全直接利用者と専用テストを含む追加の読み取り範囲を指定し、専用 factory の接続型と既存 adapter 互換性を確定する。
