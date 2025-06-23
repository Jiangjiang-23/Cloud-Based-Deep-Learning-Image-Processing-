describe('Happy path', () => {
  it('happy path', () => {
    const name = 'Stephen Curry';
    const email = `Curry${Date.now()}@gmail.com`; // email
    const password = 'AAAAHHHHHHH';
    const newTitle = 'Happy'

    cy.visit('http://localhost:3000/'); 

    // push register button
    cy.contains('Register').click();

    // fillin 
    cy.get('input[type="text"]').eq(0).type(email); 
    cy.get('input[type="text"]').eq(1).type(name); 
    cy.get('input[type="password"]').eq(0).type(password);
    cy.get('input[type="password"]').eq(1).type(password);

    // click the register button
    cy.contains('button', 'Register').click();

    // redirect to the dashboard
    cy.location('pathname').should('eq', '/dashboard');

    cy.contains('Try New One!').click(); // add new presentation

    cy.get('input[type="text"]').eq(0).type('Test Presentation'); 
    cy.get('textarea').eq(0).type('This is a test description.'); 
    cy.get('input[type="text"]').eq(1).type('https://upload.wikimedia.org/wikipedia/en/6/6e/University_of_New_South_Wales_Crest_Variant_2022.png'); 

    // upload
    cy.get('[data-testid="create-button"]').click();    

    cy.contains('button', 'Open').click();
    
    // Change the name of the title and the thumbnail
    cy.contains('button', 'Title').click();

    cy.get('input[type="text"]').eq(0).clear().type(newTitle); 
    cy.get('[data-testid="create-button"]').click();

    cy.contains('button', 'Thumbnail').click();
    cy.get('[data-testid="thumbnail-url-input"]').clear().type('https://upload.wikimedia.org/wikipedia/commons/4/42/UNSW_Hall_Shield.png');
    cy.get('[data-testid="save-button"]').click();

    //Add new slides
    for (let i = 0; i < 3; i++) {
      cy.contains('button', 'New Slide').click();
    }
    
    // To different slide
    for(let j = 0; j <3; j++){
      cy.contains('button', 'Next >').click();
    }

    // add textbox
    cy.contains('Add Text Box').click()
    cy.get('input[type="text"]').eq(0).clear().type('Test Presentation');
    cy.get('input[type="number"]').eq(2).clear().type('5');
    cy.get('[data-testid="Save-textbox-input"]').click();

    //add imagebox
    cy.contains('Add Image').click()
    cy.get('input[type="number"]').eq(0).clear().type('50');
    cy.get('input[type="number"]').eq(1).clear().type('50');
    cy.get('input[type="text"]').eq(0).clear().type('https://upload.wikimedia.org/wikipedia/en/6/6e/University_of_New_South_Wales_Crest_Variant_2022.png');
    cy.get('input[type="text"]').eq(1).type('Test');
    cy.get('[data-testid="Save-the-new-image"]').click();

    //add video
    cy.contains('Add Video').click()
    cy.get('input[type="number"]').eq(0).clear().type('70');
    cy.get('input[type="number"]').eq(1).clear().type('50');
    cy.get('input[type="text"]').eq(0).clear().type('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    cy.get('[data-testid="auto-play-checkbox"]').as('autoPlayCheckbox'); 
    cy.get('@autoPlayCheckbox').click()
    cy.get('[data-testid="auto-play-save"]').click();

    //add code
    cy.contains('Add Code Block').click()
    cy.get('[data-testid="code-input"]').type('import numpy as np');
    cy.get('input[type="number"]').eq(0).clear().type('50');
    cy.get('input[type="number"]').eq(1).clear().type('50');
    cy.get('input[type="number"]').eq(2).clear().type('3');
    cy.get('[data-testid="save-code"]').click();

    //background control
    cy.contains('Set Background').click();
    cy.get('input[value="gradient"]').check();
    cy.get('[data-testid="color-1-input"]').invoke('val', '#FF5733').trigger('input');
    cy.get('[data-testid="color-2-input"]').invoke('val', '#00ff00').trigger('input');
    cy.get('[data-testid="direction-input"]').clear().type("to right");
    cy.get('input[value="all"]').check();
    cy.get('[data-testid="save-color"]').click();

    //delete the current slide( also test the setbackground color for all the slides but not for the create the new one)
    cy.contains('button', 'New Slide').click();
    cy.contains('Delete Current Slide').click();

    // Push the delete button
    cy.contains('button', 'Delete').click();
    cy.get('[data-testid="Delete-presentation"]').click();

    //logout this website
    cy.contains('button', 'Logout').click();
    
    //Login this website
    cy.get('input[type="text"]').eq(0).type(email); 
    cy.get('input[type="password"]').eq(0).type(password); 
    cy.contains('button', 'Next').click();
  });
});

  
  