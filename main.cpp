#include <iostream>
#include <string>
#include <algorithm>
#include <cctype>

#include "include/data_structures.h"
#include "include/algorithms.h"

using namespace std;

int main() {

    string question;

    // Python se question receive karna
    getline(cin, question);

    if (question.empty()) {
        cout << "CATEGORY=general" << endl;
        return 0;
    }

    // Queue: question processing
    QuestionQueue questions;
    questions.enqueue(question);

    // Linked List: chat history
    LinkedList history;
    history.insert(question);

    // Hash Table: university categories
    UniversityHashTable info;

    info.insert("admission", "admissions");
    info.insert("fee", "fees");
    info.insert("program", "programs");
    info.insert("campus", "campus");

    // Convert question to lowercase
    transform(
        question.begin(),
        question.end(),
        question.begin(),
        [](unsigned char c) {
            return tolower(c);
        }
    );

    string category = "general";

    // Searching university keywords
    if (question.find("admission") != string::npos ||
        question.find("apply") != string::npos) {

        category = "admission";
    }
    else if (question.find("fee") != string::npos ||
             question.find("tuition") != string::npos) {

        category = "fee";
    }
    else if (question.find("program") != string::npos ||
             question.find("degree") != string::npos) {

        category = "program";
    }
    else if (question.find("campus") != string::npos ||
             question.find("location") != string::npos) {

        category = "campus";
    }

    // Output for Python backend
    cout << "CATEGORY=" << category << endl;

    return 0;
}