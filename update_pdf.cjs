const fs = require('fs');

let content = fs.readFileSync('src/features/materials/MaterialResult.tsx', 'utf8');

const newFunc = `const downloadPDF = () => {
    if (!result) return;
    import('jspdf').then(({ jsPDF }) => {
      const doc = new jsPDF();
      let y = 20;

      const checkPage = (addedHeight) => {
        if (y + addedHeight > 280) {
          doc.addPage();
          y = 20;
        }
      };

      doc.setFont("helvetica", "bold");
      doc.setFontSize(22);
      doc.text(\`Study Guide: \${topic}\`, 20, y);
      y += 15;

      // 1. Concept Explanations (Summaries)
      if (result.conceptExplanations && result.conceptExplanations.length > 0) {
        doc.setFontSize(16);
        doc.setFont("helvetica", "bold");
        checkPage(15);
        doc.text("Core Concepts Summary", 20, y);
        y += 10;
        
        doc.setFontSize(11);
        result.conceptExplanations.forEach(concept => {
          doc.setFont("helvetica", "bold");
          checkPage(10);
          const cTitle = doc.splitTextToSize(concept.concept, 170);
          doc.text(cTitle, 20, y);
          y += (cTitle.length * 5) + 2;
          
          doc.setFont("helvetica", "normal");
          const expl = doc.splitTextToSize(concept.explanation, 170);
          checkPage(expl.length * 5 + 5);
          doc.text(expl, 20, y);
          y += (expl.length * 5) + 8;
        });
      }

      // 2. Flashcards
      if (result.flashcards && result.flashcards.length > 0) {
        checkPage(20);
        y += 5;
        doc.setFontSize(16);
        doc.setFont("helvetica", "bold");
        doc.text("Flashcards", 20, y);
        y += 10;
        
        doc.setFontSize(11);
        result.flashcards.forEach((card, index) => {
          doc.setFont("helvetica", "bold");
          checkPage(15);
          doc.text(\`Q\${index + 1}: \${card.front}\`, 20, y);
          y += 7;
          
          doc.setFont("helvetica", "normal");
          const ans = doc.splitTextToSize(\`A: \${card.back}\`, 170);
          checkPage(ans.length * 5 + 5);
          doc.text(ans, 20, y);
          y += (ans.length * 5) + 8;
        });
      }
      
      doc.save(\`\${topic.replace(/\\s+/g, '_')}_Study_Materials.pdf\`);
    });
  };`;

content = content.replace(/const downloadPDF = \(\) => \{[\s\S]*?\}\);[\s\n]*\};/, newFunc);

fs.writeFileSync('src/features/materials/MaterialResult.tsx', content);
