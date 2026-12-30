import SwiftUI

/// Who's at this table, with "Report" and "Hide player" for each of them
struct PeopleSheet: View {
    @EnvironmentObject private var shelf: Shelf

    var body: some View {
        NavigationStack {
            List {
                Section {
                    if let t = shelf.now?.game { ForEach(t.people) { PersonRow(person: .init($0, t)) } }
                } footer: { Text(tr("Hide a player, and you won’t see each other’s tables any more. They aren’t told.")) }
            }
            .scrollContentBackground(.hidden).background(Color.cream).navigationTitle(tr("Players")).navigationBarTitleDisplayMode(.inline)
            .toolbar { Button(tr("Done")) { shelf.sheet = nil } }
        }
        .presentationDetents([.medium, .large])
    }
}

struct PersonRow: View {
    @EnvironmentObject private var shelf: Shelf
    let person: Shelf.Person
    @State private var sure = false
    @State private var reporting = false

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 12) {
                FacePic(a: person.a)
                VStack(alignment: .leading) {
                    Text(person.name).font(.round(.headline))
                    if !person.g.isEmpty { Text(Game.named(person.g).name).font(.round(.caption, .medium)).foregroundStyle(Color.soft) }
                }
            }
            HStack(spacing: 10) {
                Button { reporting = true } label: { Label(tr("Report"), systemImage: "flag.fill") }.accessibilityIdentifier("report")
                Button { sure = true } label: { Label(tr("Hide player"), systemImage: "eye.slash.fill") }.accessibilityIdentifier("hide")
            }
            .font(.round(.subheadline)).buttonStyle(.bordered).tint(.pink)
        }
        .padding(.vertical, 4)
        .confirmationDialog(tr("Hide %@?", person.name), isPresented: $sure, titleVisibility: .visible) {
            Button(tr("Hide player"), role: .destructive) { Task { if await shelf.hide(person) { shelf.say(tr("%@ is hidden.", person.name)) } } }
        } message: { Text(tr("You won’t see each other’s tables any more. If you’re at a table together, you leave it.")) }
        .sheet(isPresented: $reporting) { ReportSheet(person: person).environmentObject(shelf).tint(.pink).preferredColorScheme(.light) }
    }
}

struct ReportSheet: View {
    @EnvironmentObject private var shelf: Shelf
    @Environment(\.dismiss) private var dismiss
    let person: Shelf.Person
    @State private var why = ""
    @State private var text = ""
    @State private var hide = true
    @State private var sending = false
    @State private var wrong = ""

    private var reasons: [(String, String)] {
        [("name", tr("Rude name"))] + (person.g == "cafe" ? [("clue", tr("Rude clue"))] : []) + [("play", tr("Spoils the game on purpose")), ("other", tr("Something else"))]
    }

    var body: some View {
        NavigationStack {
            Form {
                Section(tr("What’s wrong?")) {
                    ForEach(reasons, id: \.0) { r in
                        Button { why = r.0 } label: {
                            HStack { Text(r.1).foregroundStyle(Color.ink); Spacer(); if why == r.0 { Image(systemName: "checkmark").fontWeight(.bold) } }
                        }
                        .accessibilityAddTraits(why == r.0 ? .isSelected : []).accessibilityIdentifier("why.\(r.0)")
                    }
                    TextField(tr("Tell us more, if you like"), text: $text, axis: .vertical).lineLimit(2...5)
                }
                Section { Toggle(tr("Also hide this player"), isOn: $hide) }
                Section {
                    Button { send() } label: { HStack { Spacer(); if sending { ProgressView() } else { Text(tr("Send")).font(.round(.headline)) }; Spacer() } }.disabled(why.isEmpty || sending).accessibilityIdentifier("send")
                } footer: { Text(wrong.isEmpty ? tr("We get the name, the table and what you write here, and we read every report. %@ isn’t told.", person.name) : wrong).foregroundStyle(wrong.isEmpty ? Color.soft : Color.pink) }
            }
            .scrollContentBackground(.hidden).background(Color.cream).navigationTitle(tr("Report %@", person.name)).navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button(tr("Cancel")) { dismiss() } } }
        }
    }

    private func send() {
        sending = true
        Task {
            let r = await shelf.report(person, why: why, text: text)
            sending = false
            guard r == "ok" else { wrong = r; return }
            dismiss()
            if hide { _ = await shelf.hide(person) }
            shelf.say(tr("Thank you. We’ll look at it."), 3.5)
        }
    }
}

/// In Settings: the people you met lately, and those you hid
struct PlayersView: View {
    @EnvironmentObject private var shelf: Shelf

    var body: some View {
        List {
            if !shelf.hidden.isEmpty {
                Section(tr("Hidden")) {
                    ForEach(shelf.hidden) { p in
                        HStack(spacing: 12) {
                            FacePic(a: p.a, size: 36)
                            Text(p.name).font(.round(.headline))
                            Spacer()
                            Button(tr("Show again")) { Task { await shelf.show(p) } }.font(.round(.subheadline)).buttonStyle(.bordered)
                        }
                    }
                }
            }
            Section(tr("You played with")) {
                if shelf.met.isEmpty { Text(tr("Nobody yet.")).foregroundStyle(Color.soft) }
                ForEach(shelf.met) { PersonRow(person: $0) }
            }
        }
        .scrollContentBackground(.hidden).background(Color.cream).navigationTitle(tr("Players")).navigationBarTitleDisplayMode(.inline)
    }
}
